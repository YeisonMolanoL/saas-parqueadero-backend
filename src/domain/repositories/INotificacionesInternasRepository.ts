export interface NotificacionInterna {
    id: number;
    tipo: string;
    parqueaderoId: number;
    datos: Record<string, unknown>;
    titulo: string;
    mensaje: string;
    creadaEn: string;
    leidoEn: string | null;
}

export interface INotificacionesInternasRepository {
    listar(usuarioId: number, pagina: number, limite: number): Promise<{ items: NotificacionInterna[]; total: number; noLeidas: number; pagina: number; limite: number }>;
    leer(usuarioId: number, id: number): Promise<boolean>;
    obtenerConfiguracion(parqueaderoId: number): Promise<number>;
    guardarConfiguracion(parqueaderoId: number, dias: number): Promise<void>;
    consultarQr(codigo: string): Promise<unknown | null>;
    existeQr(parqueaderoId: number, codigo: string): Promise<boolean>;
}
