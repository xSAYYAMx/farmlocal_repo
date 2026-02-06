import { Request, Response } from 'express';
import webhookService from '../services/webhook.service';
import logger from '../utils/logger';

class WebhookController {
    /**
     * POST /webhooks - Receive webhook events
     */
    async handleWebhook(req: Request, res: Response): Promise<void> {
        try {
            const { event_id, event_type, payload } = req.body;
            const signature = req.headers['x-webhook-signature'] as string;

            if (!event_id || !event_type || !payload) {
                res.status(400).json({
                    success: false,
                    error: 'Missing required fields: event_id, event_type, payload',
                });
                return;
            }

            const result = await webhookService.processWebhook(
                event_id,
                event_type,
                payload,
                signature
            );

            const statusCode = result.success ? 200 : result.isNew ? 500 : 200;

            res.status(statusCode).json({
                success: result.success,
                message: result.message,
                isNew: result.isNew,
            });
        } catch (error) {
            logger.error('Error in handleWebhook:', error);
            res.status(500).json({
                success: false,
                error: 'Internal server error',
            });
        }
    }

    /**
     * POST /webhooks/retry - Retry failed webhook events
     */
    async retryFailedEvents(req: Request, res: Response): Promise<void> {
        try {
            await webhookService.retryFailedEvents();

            res.json({
                success: true,
                message: 'Failed events retry initiated',
            });
        } catch (error) {
            logger.error('Error in retryFailedEvents:', error);
            res.status(500).json({
                success: false,
                error: 'Internal server error',
            });
        }
    }
}

export default new WebhookController();
