import { Router } from 'express';
import productRoutes from './product.routes';
import webhookRoutes from './webhook.routes';
import externalApiRoutes from './externalApi.routes';

const router = Router();

// Mount routes
router.use('/products', productRoutes);
router.use('/webhooks', webhookRoutes);
router.use('/external', externalApiRoutes);

// Health check
router.get('/health', (req, res) => {
    res.json({
        success: true,
        message: 'FarmLokal API is running',
        timestamp: new Date().toISOString(),
    });
});

export default router;
