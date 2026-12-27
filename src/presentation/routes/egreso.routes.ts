import { Router } from 'express';
import { EgresoController } from '../controllers/EgresoController.js';
import { authenticateToken, requireParqueaderoOperativo, requireRoles } from '../middlewares/auth.middleware.js';
import { salidaOperacionalLimiter } from '../middlewares/rateLimit.middlewares.js';

const router: Router = Router();

router.use(authenticateToken, requireParqueaderoOperativo);

router.post('/', salidaOperacionalLimiter, EgresoController.registrar);
router.get('/turno/:turnoId', EgresoController.listarPorTurno);

export default router;
