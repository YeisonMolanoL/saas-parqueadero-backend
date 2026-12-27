import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('la programación evita intentar insertar recordatorios ya registrados', async () => {
    const fuente = await readFile(new URL('../services/ProcesadorNotificacionesInternas.ts', import.meta.url), 'utf8');
    assert.match(fuente, /LEFT JOIN notificaciones_outbox existente[\s\S]*?existente\.id IS NULL/);
});

test('la migración comprueba columna e índice antes de crearlos', async () => {
    const sql = await readFile(new URL('../database/migrations/001_notificaciones_internas.sql', import.meta.url), 'utf8');
    assert.match(sql, /information_schema\.COLUMNS/i);
    assert.match(sql, /information_schema\.STATISTICS/i);
});

test('las notificaciones consultan el QR existente de la mensualidad', async () => {
    const fuente = await readFile(new URL('./MySQLNotificacionesInternasRepository.ts', import.meta.url), 'utf8');
    assert.match(fuente, /WHERE c\.codigo_qr = \?/);
    assert.match(fuente, /parqueadero_id = \? AND codigo_qr = \?/);
    assert.doesNotMatch(fuente, /codigo_consulta/);
});

test('la consulta QR conserva el caso de uso existente y agrega el aviso', async () => {
    const ruta = await readFile(new URL('../../presentation/routes/consultaMensualidadQr.routes.ts', import.meta.url), 'utf8');
    assert.match(ruta, /new ConsultarEstadoMensualidadQrUseCase\(/);
    assert.match(ruta, /\.ejecutar\(/);
    assert.match(ruta, /avisoVencimiento/);
});

test('el QR permanece vigente durante todo el día de vencimiento en Bogotá', async () => {
    const { mensualidadVigenteEnFecha } = await import('../../presentation/routes/consultaMensualidadQr.routes.js');
    const vencimiento = new Date('2026-12-30T00:00:00Z');
    assert.equal(mensualidadVigenteEnFecha(vencimiento, 'AL_DIA', new Date('2026-12-31T04:59:59Z')), true);
    assert.equal(mensualidadVigenteEnFecha(vencimiento, 'AL_DIA', new Date('2026-12-31T05:00:00Z')), false);
    assert.equal(mensualidadVigenteEnFecha(vencimiento, 'CANCELADA', new Date('2026-12-30T15:00:00Z')), false);
});
