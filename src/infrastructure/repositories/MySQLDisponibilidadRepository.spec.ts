import assert from 'node:assert/strict';
import test from 'node:test';
import { MySQLDisponibilidadRepository } from './MySQLDisponibilidadRepository.js';

test('consulta por parqueadero y convierte el conteo del motor', async () => {
  const repository = new MySQLDisponibilidadRepository(async (sql, id) => {
    assert.equal(id, 42);
    assert.match(sql, /ticket\.parqueadero_id = suscripcion\.parqueadero_id/);
    assert.match(sql, /ticket\.estado = 'ACTIVO'/);
    assert.match(sql, /ORDER BY suscripcion\.id DESC LIMIT 1/);
    return [{ capacidad: 10, activos: '3', estadoParqueadero: 'ACTIVO', estadoPago: 'APROBADO', fechaVencimiento: '2026-12-27' }];
  });
  assert.deepEqual(await repository.obtener(42), { capacidad: 10, activos: 3, estadoParqueadero: 'ACTIVO', estadoPago: 'APROBADO', fechaVencimiento: '2026-12-27' });
});

test('conserva ausencia y límite nulo', async () => {
  assert.equal(await new MySQLDisponibilidadRepository(async () => []).obtener(42), null);
  const repository = new MySQLDisponibilidadRepository(async () => [{ capacidad: null, activos: '0', estadoParqueadero: 'ACTIVO', estadoPago: null, fechaVencimiento: null }]);
  assert.equal((await repository.obtener(42))?.capacidad, null);
});
