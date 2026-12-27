import assert from 'node:assert/strict';
import test from 'node:test';
import { ConsultarDisponibilidadUseCase, DisponibilidadNoCalculable } from './ConsultarDisponibilidadUseCase.js';
import type { DatosDisponibilidad } from '../../domain/repositories/IDisponibilidadRepository.js';

const base: DatosDisponibilidad = {
  capacidad: 10, activos: 3, estadoParqueadero: 'OPERATIVO', estadoPago: 'APROBADO', fechaVencimiento: '2026-12-27'
};

function caso(datos: DatosDisponibilidad | null) {
  return new ConsultarDisponibilidadUseCase({ obtener: async (id) => {
    assert.equal(id, 42);
    return datos;
  } }, () => '2026-12-27');
}

for (const [capacidad, activos, disponibles] of [[10, 3, 7], [10, 10, 0], [10, 12, 0], [0, 0, 0]] as const) {
  test(`capacidad ${capacidad}, activos ${activos}`, async () => {
    assert.deepEqual(await caso({ ...base, capacidad, activos }).ejecutar(42), { capacidad, activos, disponibles });
  });
}

test('prueba gratuita no exige pago ni vencimiento', async () => {
  assert.equal((await caso({ ...base, estadoParqueadero: 'PRUEBA_GRATUITA', estadoPago: null, fechaVencimiento: null }).ejecutar(42)).disponibles, 7);
});

test('rechaza ausencia, límites inválidos y suscripción no vigente', async () => {
  for (const datos of [null, { ...base, capacidad: null }, { ...base, capacidad: -1 },
    { ...base, capacidad: 1.5 }, { ...base, activos: -1 }, { ...base, estadoPago: 'PENDIENTE' },
    { ...base, fechaVencimiento: '2026-12-26' }, { ...base, fechaVencimiento: null }]) {
    await assert.rejects(caso(datos).ejecutar(42), DisponibilidadNoCalculable);
  }
});

test('propaga fallos inesperados del repositorio', async () => {
  const fallo = new Error('fallo de lectura');
  const consulta = new ConsultarDisponibilidadUseCase({ obtener: async () => { throw fallo; } });
  await assert.rejects(consulta.ejecutar(42), (error) => error === fallo);
});
