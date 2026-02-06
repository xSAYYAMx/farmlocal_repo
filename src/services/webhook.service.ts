import crypto from 'crypto';
import database from '../database';
import logger from '../utils/logger';
import { RowDataPacket } from 'mysql2';

interface WebhookEvent {
    id?: number;
    event_id: string;
    event_type: string;
    payload: any;
    status: 'pending' | 'processing' | 'completed' | 'failed';
    retry_count: number;
}

/**
 * Webhook API Service with:
 * - Idempotency using event_id
 * - Safe retry handling
 * - Event deduplication
 * - Signature verification
 */
class WebhookService {
    private readonly MAX_RETRIES = 3;

    /**
     * Process incoming webhook with idempotency
     */
    async processWebhook(
        eventId: string,
        eventType: string,
        payload: any,
        signature?: string
    ): Promise<{ success: boolean; message: string; isNew: boolean }> {
        try {
            // Verify signature if provided
            if (signature && !this.verifySignature(payload, signature)) {
                logger.warn('Webhook signature verification failed', { eventId });
                return { success: false, message: 'Invalid signature', isNew: false };
            }

            // Check if event already exists (idempotency)
            const existing = await this.getEventById(eventId);
            if (existing) {
                logger.info(`Webhook event ${eventId} already processed`, {
                    status: existing.status,
                });
                return {
                    success: existing.status === 'completed',
                    message: 'Event already processed',
                    isNew: false,
                };
            }

            // Store event
            await this.storeEvent({
                event_id: eventId,
                event_type: eventType,
                payload,
                status: 'pending',
                retry_count: 0,
            });

            // Process event
            const result = await this.handleEvent(eventId, eventType, payload);

            return {
                success: result,
                message: result ? 'Event processed successfully' : 'Event processing failed',
                isNew: true,
            };
        } catch (error) {
            logger.error('Webhook processing error:', error);
            return { success: false, message: 'Internal error', isNew: false };
        }
    }

    /**
     * Handle specific event types
     */
    private async handleEvent(
        eventId: string,
        eventType: string,
        payload: any
    ): Promise<boolean> {
        try {
            // Update status to processing
            await this.updateEventStatus(eventId, 'processing');

            logger.info(`Processing webhook event: ${eventType}`, { eventId });

            // Handle different event types
            switch (eventType) {
                case 'product.created':
                    await this.handleProductCreated(payload);
                    break;
                case 'product.updated':
                    await this.handleProductUpdated(payload);
                    break;
                case 'product.deleted':
                    await this.handleProductDeleted(payload);
                    break;
                case 'order.placed':
                    await this.handleOrderPlaced(payload);
                    break;
                default:
                    logger.warn(`Unknown event type: ${eventType}`);
            }

            // Mark as completed
            await this.updateEventStatus(eventId, 'completed');
            return true;
        } catch (error) {
            logger.error(`Event processing failed: ${eventId}`, error);
            await this.handleEventFailure(eventId);
            return false;
        }
    }

    /**
     * Handle event failure with retry logic
     */
    private async handleEventFailure(eventId: string): Promise<void> {
        const event = await this.getEventById(eventId);
        if (!event) return;

        const newRetryCount = event.retry_count + 1;

        if (newRetryCount >= this.MAX_RETRIES) {
            await this.updateEventStatus(eventId, 'failed', newRetryCount);
            logger.error(`Event ${eventId} failed after ${this.MAX_RETRIES} retries`);
        } else {
            await this.updateEventStatus(eventId, 'pending', newRetryCount);
            logger.warn(`Event ${eventId} will be retried (${newRetryCount}/${this.MAX_RETRIES})`);
        }
    }

    /**
     * Event handlers
     */
    private async handleProductCreated(payload: any): Promise<void> {
        logger.info('Handling product.created event', payload);
        // Implementation: Create product in database
    }

    private async handleProductUpdated(payload: any): Promise<void> {
        logger.info('Handling product.updated event', payload);
        // Implementation: Update product in database
    }

    private async handleProductDeleted(payload: any): Promise<void> {
        logger.info('Handling product.deleted event', payload);
        // Implementation: Soft delete or remove product
    }

    private async handleOrderPlaced(payload: any): Promise<void> {
        logger.info('Handling order.placed event', payload);
        // Implementation: Process order, update inventory
    }

    /**
     * Database operations
     */
    private async storeEvent(event: WebhookEvent): Promise<void> {
        const sql = `
      INSERT INTO webhook_events (event_id, event_type, payload, status, retry_count)
      VALUES (?, ?, ?, ?, ?)
    `;
        await database.query(sql, [
            event.event_id,
            event.event_type,
            JSON.stringify(event.payload),
            event.status,
            event.retry_count,
        ]);
    }

    private async getEventById(eventId: string): Promise<WebhookEvent | null> {
        const sql = 'SELECT * FROM webhook_events WHERE event_id = ?';
        const rows = await database.query<RowDataPacket[]>(sql, [eventId]);

        if (rows.length === 0) return null;

        const row = rows[0];
        return {
            id: row.id,
            event_id: row.event_id,
            event_type: row.event_type,
            payload: JSON.parse(row.payload),
            status: row.status,
            retry_count: row.retry_count,
        };
    }

    private async updateEventStatus(
        eventId: string,
        status: WebhookEvent['status'],
        retryCount?: number
    ): Promise<void> {
        let sql = 'UPDATE webhook_events SET status = ?';
        const params: any[] = [status];

        if (retryCount !== undefined) {
            sql += ', retry_count = ?';
            params.push(retryCount);
        }

        if (status === 'completed') {
            sql += ', processed_at = NOW()';
        }

        sql += ' WHERE event_id = ?';
        params.push(eventId);

        await database.query(sql, params);
    }

    /**
     * Verify webhook signature
     */
    private verifySignature(payload: any, signature: string): boolean {
        const secret = process.env.WEBHOOK_SECRET || 'secret';
        const hash = crypto
            .createHmac('sha256', secret)
            .update(JSON.stringify(payload))
            .digest('hex');
        return hash === signature;
    }

    /**
     * Retry failed events (can be called by a cron job)
     */
    async retryFailedEvents(): Promise<void> {
        const sql = `
      SELECT * FROM webhook_events 
      WHERE status = 'pending' AND retry_count < ?
      ORDER BY created_at ASC
      LIMIT 100
    `;
        const events = await database.query<RowDataPacket[]>(sql, [this.MAX_RETRIES]);

        for (const row of events) {
            const event: WebhookEvent = {
                id: row.id,
                event_id: row.event_id,
                event_type: row.event_type,
                payload: JSON.parse(row.payload),
                status: row.status,
                retry_count: row.retry_count,
            };

            await this.handleEvent(event.event_id, event.event_type, event.payload);
        }
    }
}

export default new WebhookService();
