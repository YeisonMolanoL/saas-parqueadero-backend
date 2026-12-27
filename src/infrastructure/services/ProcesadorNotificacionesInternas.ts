import type { RowDataPacket } from 'mysql2';
import { dbPool } from '../database/mysql.config.js';
import { fechaCalendario } from '../../domain/services/RecordatorioInternoMensualidad.js';

interface Evento extends RowDataPacket { id: number; tipo: string; parqueadero_id: number; }

export class ProcesadorNotificacionesInternas {
    private ejecutando = false;

    iniciar(): void {
        void this.ejecutar();
        setInterval(() => void this.ejecutar(), 60_000).unref();
    }

    async ejecutar(): Promise<void> {
        if (this.ejecutando) return;
        this.ejecutando = true;
        try {
            const hoy = fechaCalendario(new Date());
            await dbPool.execute(`
                INSERT INTO notificaciones_outbox (clave_evento, tipo, parqueadero_id, datos)
                SELECT CONCAT('recordatorio:', c.id, ':', c.fecha_vencimiento), 'VENCIMIENTO_CLIENTE', c.parqueadero_id,
                       JSON_OBJECT('clienteMensualId', c.id, 'fechaVencimiento', DATE_FORMAT(c.fecha_vencimiento, '%Y-%m-%d'))
                FROM clientes_mensuales c
                LEFT JOIN configuracion_notificaciones_internas cfg ON cfg.parqueadero_id = c.parqueadero_id
                LEFT JOIN notificaciones_outbox existente ON existente.clave_evento = CONCAT('recordatorio:', c.id, ':', c.fecha_vencimiento)
                WHERE c.estado != 'CANCELADA' AND c.fecha_vencimiento >= ?
                  AND c.fecha_vencimiento <= DATE_ADD(?, INTERVAL COALESCE(cfg.dias_anticipacion, 2) DAY)
                  AND existente.id IS NULL
                ON DUPLICATE KEY UPDATE clave_evento = notificaciones_outbox.clave_evento
            `, [hoy, hoy]);
            for (let i = 0; i < 100; i++) {
                const connection = await dbPool.getConnection();
                let id: number | undefined;
                try {
                    await connection.beginTransaction();
                    const [rows] = await connection.execute<Evento[]>(`
                        SELECT id, tipo, parqueadero_id FROM notificaciones_outbox
                        WHERE estado = 'PENDIENTE' AND disponible_en <= NOW()
                        ORDER BY id LIMIT 1 FOR UPDATE SKIP LOCKED
                    `);
                    const evento = rows[0];
                    if (!evento) { await connection.commit(); break; }
                    id = evento.id;
                    if (evento.tipo === 'RENOVACION_SAAS' || evento.tipo === 'RENOVACION_CLIENTE') {
                        const esSaas = evento.tipo === 'RENOVACION_SAAS';
                        await connection.execute(`
                            INSERT INTO notificaciones_internas (evento_id, usuario_id, parqueadero_id, tipo, datos)
                            SELECT o.id, u.id, o.parqueadero_id, o.tipo, o.datos
                            FROM notificaciones_outbox o JOIN usuarios u ON 1 = 1 JOIN roles r ON r.id = u.rol_id
                            WHERE o.id = ? AND u.estado = 'ACTIVO' AND r.nombre = ?
                              AND (? = 1 OR u.parqueadero_id = o.parqueadero_id)
                            ON DUPLICATE KEY UPDATE evento_id = notificaciones_internas.evento_id
                        `, [id, esSaas ? 'SUPER_ADMIN' : 'ADMIN_PARQUEADERO', esSaas ? 1 : 0]);
                    } else if (evento.tipo !== 'VENCIMIENTO_CLIENTE') {
                        throw new Error(`Tipo de evento desconocido: ${evento.tipo}`);
                    }
                    await connection.execute(`UPDATE notificaciones_outbox SET estado = 'PROCESADO', procesado_en = NOW(), intentos = intentos + 1 WHERE id = ?`, [id]);
                    await connection.commit();
                } catch (error: unknown) {
                    await connection.rollback();
                    if (id !== undefined) {
                        await connection.execute(`UPDATE notificaciones_outbox SET intentos = intentos + 1,
                            disponible_en = DATE_ADD(NOW(), INTERVAL LEAST(300, POW(2, LEAST(intentos + 1, 8))) SECOND)
                            WHERE id = ? AND estado = 'PENDIENTE'`, [id]);
                    }
                    console.error('Error al procesar notificación interna', error);
                    break;
                } finally { connection.release(); }
            }
        } catch (error: unknown) { console.error('Error al programar notificaciones internas', error); }
        finally { this.ejecutando = false; }
    }
}
