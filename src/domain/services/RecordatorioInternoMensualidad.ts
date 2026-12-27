export function fechaCalendario(fecha: Date, zona = 'America/Bogota'): string {
    const partes = new Intl.DateTimeFormat('en-CA', { timeZone: zona, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(fecha);
    const parte = (tipo: string) => partes.find(p => p.type === tipo)!.value;
    return `${parte('year')}-${parte('month')}-${parte('day')}`;
}

export function correspondeRecordatorio(hoy: string, vencimiento: string, dias: number, activo: boolean): boolean {
    if (!activo || !Number.isInteger(dias) || dias < 0 || !/^\d{4}-\d{2}-\d{2}$/.test(hoy) || !/^\d{4}-\d{2}-\d{2}$/.test(vencimiento)) return false;
    const diferencia = (Date.parse(`${vencimiento}T00:00:00Z`) - Date.parse(`${hoy}T00:00:00Z`)) / 86400000;
    return Number.isFinite(diferencia) && diferencia >= 0 && diferencia <= dias;
}
