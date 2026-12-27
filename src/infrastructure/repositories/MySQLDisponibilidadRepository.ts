import type { RowDataPacket } from 'mysql2';
import type { DatosDisponibilidad, IDisponibilidadRepository } from '../../domain/repositories/IDisponibilidadRepository.js';
import { dbPool } from '../database/mysql.config.js';

interface DisponibilidadRow {
  capacidad: number | null;
  activos: number | string;
  estadoParqueadero: string;
  estadoPago: string | null;
  fechaVencimiento: string | null;
}

export class MySQLDisponibilidadRepository implements IDisponibilidadRepository {
  constructor(private readonly consultar: (sql: string, id: number) => Promise<DisponibilidadRow[]> = async (sql, id) => {
    const [rows] = await dbPool.execute<(DisponibilidadRow & RowDataPacket)[]>(sql, [id]);
    return rows;
  }) {}

  async obtener(parqueaderoId: number): Promise<DatosDisponibilidad | null> {
    const rows = await this.consultar(`
      SELECT plan.limite_motos AS capacidad, parqueadero.estado AS estadoParqueadero,
             suscripcion.estado_pago AS estadoPago,
             DATE_FORMAT(suscripcion.fecha_vencimiento, '%Y-%m-%d') AS fechaVencimiento,
             (SELECT COUNT(*) FROM tickets ticket
              WHERE ticket.parqueadero_id = suscripcion.parqueadero_id AND ticket.estado = 'ACTIVO') AS activos
      FROM suscripciones_parqueadero suscripcion
      INNER JOIN planes_saas plan ON plan.id = suscripcion.plan_id
      INNER JOIN parqueaderos parqueadero ON parqueadero.id = suscripcion.parqueadero_id
      WHERE suscripcion.parqueadero_id = ?
      ORDER BY suscripcion.id DESC LIMIT 1
    `, parqueaderoId);
    const fila = rows[0];
    if (!fila) return null;
    return {
      capacidad: fila.capacidad === null ? null : Number(fila.capacidad), activos: Number(fila.activos),
      estadoParqueadero: fila.estadoParqueadero, estadoPago: fila.estadoPago, fechaVencimiento: fila.fechaVencimiento
    };
  }
}
