export interface DatosDisponibilidad {
  capacidad: number | null;
  activos: number;
  estadoParqueadero: string;
  estadoPago: string | null;
  fechaVencimiento: string | null;
}

export interface IDisponibilidadRepository {
  obtener(parqueaderoId: number): Promise<DatosDisponibilidad | null>;
}

export interface Disponibilidad {
  capacidad: number;
  activos: number;
  disponibles: number;
}
