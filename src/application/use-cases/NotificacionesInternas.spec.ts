import test from 'node:test';
import assert from 'node:assert/strict';
import { registrarEventoInterno } from '../../infrastructure/repositories/NotificacionesInternasOutbox.js';
import type { PoolConnection } from 'mysql2/promise';

test('registra evento estable y datos usando la conexión de la transacción', async () => {
    const llamadas: unknown[][] = [];
    const conexion = { execute: async (...args: unknown[]) => { llamadas.push(args); } } as unknown as PoolConnection;
    await registrarEventoInterno(conexion, 'cliente:42', 'RENOVACION_CLIENTE', 7, { pagoId: 42 });
    assert.equal(llamadas.length, 1);
    assert.deepEqual(llamadas[0]?.[1], ['cliente:42', 'RENOVACION_CLIENTE', 7, '{"pagoId":42}']);
    assert.match(String(llamadas[0]?.[0]), /ON DUPLICATE KEY UPDATE/);
});

test('propaga errores de escritura para revertir la renovación', async () => {
    const conexion = { execute: async () => { throw new Error('fallo'); } } as unknown as PoolConnection;
    await assert.rejects(registrarEventoInterno(conexion, 'saas:1', 'RENOVACION_SAAS', 7, {}), /fallo/);
});
