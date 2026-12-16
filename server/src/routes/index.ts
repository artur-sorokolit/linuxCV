import contactRoutes from './contact.routes';
import chatRoutes from './chat.routes';
import vitalsRoutes from './vitals.routes';
import { Router } from 'express';

const router = Router();

router.use('/contact', contactRoutes);
router.use('/chat', chatRoutes);
router.use('/vitals', vitalsRoutes);

export default router;
