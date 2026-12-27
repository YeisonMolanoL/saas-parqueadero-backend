import { Router } from 'express';
import type { Request, Response } from 'express';
import QRCode from 'qrcode';
import { MySQLNotificacionesInternasRepository } from '../../infrastructure/repositories/MySQLNotificacionesInternasRepository.js';
import { authenticateToken, requireRoles } from '../middlewares/auth.middleware.js';

const router: Router = Router();
const repo = new MySQLNotificacionesInternasRepository();
const errorRespuesta = (res: Response, error: unknown) => res.status(500).json({ error: error instanceof Error ? error.message : 'No fue posible completar la operación.' });

router.use(authenticateToken, requireRoles('SUPER_ADMIN', 'ADMIN_PARQUEADERO'));
router.get('/qr/:codigo', requireRoles('ADMIN_PARQUEADERO'), async (req: Request, res: Response) => {
    try {
        const codigo = req.params.codigo;
        if (typeof codigo !== 'string' || !await repo.existeQr(req.user!.parqueaderoId, codigo)) { res.status(404).json({ error: 'Mensualidad no encontrada.' }); return; }
        const url = new URL(`/m/${encodeURIComponent(codigo)}`, process.env.CLIENT_URL || 'http://localhost:4200');
        res.json({ data: { imagen: await QRCode.toDataURL(url.toString()) } });
    } catch (error: unknown) { errorRespuesta(res, error); }
});
router.get('/configuracion', requireRoles('ADMIN_PARQUEADERO'), async (req: Request, res: Response) => {
    try { res.json({ data: { diasAnticipacion: await repo.obtenerConfiguracion(req.user!.parqueaderoId) } }); }
    catch (error: unknown) { errorRespuesta(res, error); }
});
router.put('/configuracion', requireRoles('ADMIN_PARQUEADERO'), async (req: Request, res: Response) => {
    const dias = req.body?.diasAnticipacion;
    if (!Number.isInteger(dias) || dias < 0 || dias > 30) { res.status(400).json({ error: 'La anticipación debe estar entre 0 y 30 días.' }); return; }
    try { await repo.guardarConfiguracion(req.user!.parqueaderoId, dias); res.json({ data: { diasAnticipacion: dias } }); }
    catch (error: unknown) { errorRespuesta(res, error); }
});
router.get('/', async (req: Request, res: Response) => {
    const pagina = Number(req.query.pagina ?? 1), limite = Number(req.query.limite ?? 20);
    if (!Number.isSafeInteger(pagina) || pagina < 1 || !Number.isSafeInteger(limite) || limite < 1 || limite > 100 || pagina > 1_000_000) {
        res.status(400).json({ error: 'Paginación inválida.' }); return;
    }
    try { res.json({ data: await repo.listar(req.user!.usuarioId, pagina, limite) }); }
    catch (error: unknown) { errorRespuesta(res, error); }
});
router.patch('/:id/leer', async (req: Request, res: Response) => {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id) || id <= 0) { res.status(400).json({ error: 'Identificador inválido.' }); return; }
    try {
        if (!await repo.leer(req.user!.usuarioId, id)) { res.status(404).json({ error: 'Notificación no encontrada.' }); return; }
        res.json({ data: { leida: true } });
    } catch (error: unknown) { errorRespuesta(res, error); }
});
export default router;
