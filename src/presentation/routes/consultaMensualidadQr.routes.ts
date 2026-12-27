import { Router } from 'express';
import { MySQLNotificacionesInternasRepository } from '../../infrastructure/repositories/MySQLNotificacionesInternasRepository.js';

const router: Router = Router();
const repo = new MySQLNotificacionesInternasRepository();
router.get('/:codigo', async (req, res) => {
    try {
        const data = await repo.consultarQr(req.params.codigo);
        if (!data) { res.status(404).json({ error: 'Mensualidad no encontrada.' }); return; }
        res.json({ data });
    } catch (error: unknown) {
        res.status(500).json({ error: error instanceof Error ? error.message : 'No fue posible consultar la mensualidad.' });
    }
});
export default router;
