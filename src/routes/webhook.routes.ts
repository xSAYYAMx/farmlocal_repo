import { Router } from 'express';
import webhookController from '../controllers/webhook.controller';

const router = Router();

/**
 * POST /webhooks - Receive webhook events
 */
router.post('/', webhookController.handleWebhook.bind(webhookController));

/**
 * POST /webhooks/retry - Retry failed events
 */
router.post('/retry', webhookController.retryFailedEvents.bind(webhookController));

export default router;
