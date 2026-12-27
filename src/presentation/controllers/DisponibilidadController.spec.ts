import assert from 'node:assert/strict';
import test from 'node:test';
import type { Request, Response } from 'express';
import { crearConsultaDisponibilidad } from './DisponibilidadController.js';
import { DisponibilidadNoCalculable } from '../../application/use-cases/ConsultarDisponibilidadUseCase.js';

for (const [error, status] of [[new DisponibilidadNoCalculable(), 409], [new Error('fallo'), 500]] as const) {
  test(`respuesta ${status} ante error`, async () => {
    let codigo = 0;
    let cuerpo: unknown;
    const res = { status: (n: number) => { codigo = n; return res; }, json: (data: unknown) => { cuerpo = data; } };
    const handler = crearConsultaDisponibilidad({ ejecutar: async () => { throw error; } });
    await handler({ user: { parqueaderoId: 42 } } as Request, res as unknown as Response);
    assert.equal(codigo, status);
    assert.ok(cuerpo && typeof cuerpo === 'object' && 'error' in cuerpo);
  });
}

test('responde datos del parqueadero de sesión', async () => {
  let codigo = 0;
  let cuerpo: unknown;
  const datos = { capacidad: 10, activos: 3, disponibles: 7 };
  const res = { status: (n: number) => { codigo = n; return res; }, json: (data: unknown) => { cuerpo = data; } };
  const handler = crearConsultaDisponibilidad({ ejecutar: async (id) => { assert.equal(id, 42); return datos; } });
  await handler({ user: { parqueaderoId: 42 } } as Request, res as unknown as Response);
  assert.equal(codigo, 200);
  assert.deepEqual(cuerpo, { data: datos });
});
