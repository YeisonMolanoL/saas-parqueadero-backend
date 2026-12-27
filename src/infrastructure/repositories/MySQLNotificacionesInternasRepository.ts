import type { RowDataPacket } from 'mysql2';
import type { INotificacionesInternasRepository, NotificacionInterna } from '../../domain/repositories/INotificacionesInternasRepository.js';
import { correspondeRecordatorio, fechaCalendario } from '../../domain/services/RecordatorioInternoMensualidad.js';
import { dbPool } from '../database/mysql.config.js';

export class MySQLNotificacionesInternasRepository implements INotificacionesInternasRepository {
    async listar(usuarioId: number, pagina: number, limite: number) {
        if (!Number.isSafeInteger(pagina) || pagina < 1 || !Number.isSafeInteger(limite) || limite < 1 || limite > 100) throw new TypeError('Paginación inválida.');
        const [rows] = await dbPool.execute<RowDataPacket[]>(`
            SELECT n.id, n.tipo, n.parqueadero_id, n.datos, n.creado_en, n.leido_en,
                   p.nombre_comercial AS nombre_parqueadero, c.placa, c.nombre_propietario
            FROM notificaciones_internas n
            JOIN parqueaderos p ON p.id = n.parqueadero_id
            LEFT JOIN clientes_mensuales c ON c.id = JSON_UNQUOTE(JSON_EXTRACT(n.datos, '$.clienteMensualId')) AND c.parqueadero_id = n.parqueadero_id
            WHERE n.usuario_id = ? ORDER BY n.id DESC LIMIT ${limite} OFFSET ${(pagina - 1) * limite}
        `, [usuarioId]);
        const [conteo] = await dbPool.execute<RowDataPacket[]>(`
            SELECT COUNT(*) AS total, COALESCE(SUM(leido_en IS NULL), 0) AS no_leidas
            FROM notificaciones_internas WHERE usuario_id = ?
        `, [usuarioId]);
        const items: NotificacionInterna[] = rows.map(r => {
            const saas = r.tipo === 'RENOVACION_SAAS';
            return {
                id: Number(r.id), tipo: r.tipo, parqueaderoId: r.parqueadero_id,
                datos: { ...r.datos, nombreParqueadero: r.nombre_parqueadero, ...(r.placa ? { placa: r.placa, nombreCliente: r.nombre_propietario } : {}) },
                titulo: saas ? 'Suscripción renovada' : 'Mensualidad renovada',
                mensaje: saas ? `${r.nombre_parqueadero} renovó su suscripción.` : `${r.nombre_propietario ?? 'Un cliente'}${r.placa ? ` (${r.placa})` : ''} renovó su mensualidad.`,
                creadaEn: r.creado_en, leidoEn: r.leido_en
            };
        });
        return { items, total: Number(conteo[0]?.total ?? 0), noLeidas: Number(conteo[0]?.no_leidas ?? 0), pagina, limite };
    }

    async leer(usuarioId: number, id: number): Promise<boolean> {
        const [resultado] = await dbPool.execute<import('mysql2').ResultSetHeader>(`
            UPDATE notificaciones_internas SET leido_en = COALESCE(leido_en, NOW()) WHERE id = ? AND usuario_id = ?
        `, [id, usuarioId]);
        return resultado.affectedRows > 0;
    }

    async obtenerConfiguracion(parqueaderoId: number): Promise<number> {
        const [rows] = await dbPool.execute<RowDataPacket[]>(`SELECT dias_anticipacion FROM configuracion_notificaciones_internas WHERE parqueadero_id = ?`, [parqueaderoId]);
        return Number(rows[0]?.dias_anticipacion ?? 2);
    }

    async guardarConfiguracion(parqueaderoId: number, dias: number): Promise<void> {
        await dbPool.execute(`INSERT INTO configuracion_notificaciones_internas (parqueadero_id, dias_anticipacion) VALUES (?, ?)
            ON DUPLICATE KEY UPDATE dias_anticipacion = VALUES(dias_anticipacion)`, [parqueaderoId, dias]);
    }

    async consultarQr(codigo: string): Promise<unknown | null> {
        const [rows] = await dbPool.execute<RowDataPacket[]>(`
            SELECT c.placa, c.nombre_propietario, c.tratamiento, c.parqueadero_id, c.fecha_vencimiento, c.estado,
                   p.nombre_comercial, COALESCE(cfg.dias_anticipacion, 2) AS dias,
                   t.id AS ticket_id, t.fecha_entrada, t.tipo_vehiculo, o.id AS recordatorio_id
            FROM clientes_mensuales c JOIN parqueaderos p ON p.id = c.parqueadero_id
            LEFT JOIN configuracion_notificaciones_internas cfg ON cfg.parqueadero_id = c.parqueadero_id
            LEFT JOIN tickets t ON t.parqueadero_id = c.parqueadero_id AND t.placa = c.placa AND t.estado = 'ACTIVO'
            LEFT JOIN notificaciones_outbox o ON o.clave_evento = CONCAT('recordatorio:', c.id, ':', c.fecha_vencimiento) AND o.estado = 'PROCESADO'
            WHERE c.codigo_consulta = ? ORDER BY t.id DESC LIMIT 1
        `, [codigo]);
        const r = rows[0];
        if (!r) return null;
        const hoy = fechaCalendario(new Date());
        const vigente = r.estado !== 'CANCELADA' && r.fecha_vencimiento >= hoy;
        return {
            placa: r.placa, nombreCliente: r.nombre_propietario, tratamiento: r.tratamiento,
            parqueaderoId: r.parqueadero_id, nombreParqueadero: r.nombre_comercial,
            fechaVencimiento: r.fecha_vencimiento, estadoMensualidad: r.estado,
            mensualidadVigente: vigente,
            avisoVencimiento: r.recordatorio_id && correspondeRecordatorio(hoy, r.fecha_vencimiento, Number(r.dias), vigente) ? { fechaVencimiento: r.fecha_vencimiento } : null,
            vehiculo: r.ticket_id ? { estado: 'DENTRO', ticketActivo: { ticketId: r.ticket_id, fechaEntrada: r.fecha_entrada, tipoVehiculo: r.tipo_vehiculo } } : { estado: 'FUERA' }
        };
    }

    async existeQr(parqueaderoId: number, codigo: string): Promise<boolean> {
        const [rows] = await dbPool.execute<RowDataPacket[]>(`SELECT id FROM clientes_mensuales WHERE parqueadero_id = ? AND codigo_consulta = ? LIMIT 1`, [parqueaderoId, codigo]);
        return rows.length > 0;
    }
}
