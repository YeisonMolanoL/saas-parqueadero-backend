import test from 'node:test';
import assert from 'node:assert/strict';
import { correspondeRecordatorio, fechaCalendario } from './RecordatorioInternoMensualidad.js';

test('fecha local del parqueadero conserva el día calendario', () => {
    assert.equal(fechaCalendario(new Date('2027-01-01T02:00:00Z')), '2026-12-31');
});

test('recordatorio usa días calendario e incluye el umbral y vencimiento', () => {
    assert.equal(correspondeRecordatorio('2026-12-27', '2026-12-30', 2, true), false);
    assert.equal(correspondeRecordatorio('2026-12-28', '2026-12-30', 2, true), true);
    assert.equal(correspondeRecordatorio('2026-12-30', '2026-12-30', 2, true), true);
    assert.equal(correspondeRecordatorio('2026-12-31', '2026-12-30', 2, true), false);
    assert.equal(correspondeRecordatorio('2027-01-01', '2027-01-03', 2, false), false);
});
