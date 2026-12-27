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
