import type { Request, Response } from 'express';
import { ConsultarDisponibilidadUseCase, DisponibilidadNoCalculable } from '../../application/use-cases/ConsultarDisponibilidadUseCase.js';
import { MySQLDisponibilidadRepository } from '../../infrastructure/repositories/MySQLDisponibilidadRepository.js';
import type { Disponibilidad } from '../../domain/repositories/IDisponibilidadRepository.js';

const consulta = new ConsultarDisponibilidadUseCase(new MySQLDisponibilidadRepository());

export function crearConsultaDisponibilidad(consulta: { ejecutar(id: number): Promise<Disponibilidad> }) {
  return async (req: Request, res: Response): Promise<void> => {
    try {
      res.status(200).json({ data: await consulta.ejecutar(req.user!.parqueaderoId) });
    } catch (error: unknown) {
      if (error instanceof DisponibilidadNoCalculable) {
        res.status(409).json({ error: error.message });
        return;
      }
      res.status(500).json({ error: 'No se pudo consultar la disponibilidad.' });
    }
  };
}

export class DisponibilidadController {
  static consultar = crearConsultaDisponibilidad(consulta);
}
