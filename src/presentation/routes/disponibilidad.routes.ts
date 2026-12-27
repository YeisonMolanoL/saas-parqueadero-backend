import { Router } from 'express';
import type { Router as ExpressRouter } from 'express';
import { DisponibilidadController } from '../controllers/DisponibilidadController.js';
import { authenticateToken, requireParqueaderoOperativo, requireRoles } from '../middlewares/auth.middleware.js';

const router: ExpressRouter = Router();
router.get('/', authenticateToken, requireParqueaderoOperativo, requireRoles('ADMIN_PARQUEADERO', 'OPERARIO'), DisponibilidadController.consultar);
export default router;
