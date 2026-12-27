import type { Disponibilidad, IDisponibilidadRepository } from '../../domain/repositories/IDisponibilidadRepository.js';

export class DisponibilidadNoCalculable extends Error {
  constructor() {
    super('No se puede calcular la disponibilidad del parqueadero.');
  }
}

export class ConsultarDisponibilidadUseCase {
  constructor(
    private readonly repository: IDisponibilidadRepository,
    private readonly hoy: () => string = () => new Date().toISOString().slice(0, 10)
  ) {}

  async ejecutar(parqueaderoId: number): Promise<Disponibilidad> {
    const datos = await this.repository.obtener(parqueaderoId);
    if (!datos || datos.capacidad === null || !Number.isSafeInteger(datos.capacidad) || datos.capacidad < 0
      || !Number.isSafeInteger(datos.activos) || datos.activos < 0) {
      throw new DisponibilidadNoCalculable();
    }
    const elegible = datos.estadoParqueadero === 'PRUEBA_GRATUITA'
      || (datos.estadoPago === 'APROBADO' && datos.fechaVencimiento !== null && datos.fechaVencimiento >= this.hoy());
    if (!elegible) throw new DisponibilidadNoCalculable();
    return { capacidad: datos.capacidad, activos: datos.activos, disponibles: Math.max(0, datos.capacidad - datos.activos) };
  }
}
