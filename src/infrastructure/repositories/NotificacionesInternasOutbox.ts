import type { PoolConnection } from 'mysql2/promise';

export async function registrarEventoInterno(connection: PoolConnection, clave: string, tipo: string, parqueaderoId: number, datos: Record<string, unknown>): Promise<void> {
    await connection.execute(`
        INSERT INTO notificaciones_outbox (clave_evento, tipo, parqueadero_id, datos)
        VALUES (?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE clave_evento = clave_evento
    `, [clave, tipo, parqueaderoId, JSON.stringify(datos)]);
}
