import { createClient, RedisClientType } from 'redis';
import { config } from '../config';
import logger from '../utils/logger';

class RedisClient {
    private client: RedisClientType | null = null;

    async connect(): Promise<void> {
        try {
            this.client = createClient({
                socket: {
                    host: config.redis.host,
                    port: config.redis.port,
                },
                password: config.redis.password,
            });

            this.client.on('error', (err) => logger.error('Redis Client Error', err));
            this.client.on('connect', () => logger.info('Redis connected'));
            this.client.on('reconnecting', () => logger.warn('Redis reconnecting'));

            await this.client.connect();
        } catch (error) {
            logger.error('Redis connection error:', error);
            throw error;
        }
    }

    getClient(): RedisClientType {
        if (!this.client) {
            throw new Error('Redis not initialized. Call connect() first.');
        }
        return this.client;
    }

    async get(key: string): Promise<string | null> {
        const client = this.getClient();
        return await client.get(key);
    }

    async set(key: string, value: string, ttl?: number): Promise<void> {
        const client = this.getClient();
        if (ttl) {
            await client.setEx(key, ttl, value);
        } else {
            await client.set(key, value);
        }
    }

    async del(key: string): Promise<void> {
        const client = this.getClient();
        await client.del(key);
    }

    async exists(key: string): Promise<boolean> {
        const client = this.getClient();
        const result = await client.exists(key);
        return result === 1;
    }

    async disconnect(): Promise<void> {
        if (this.client) {
            await this.client.quit();
            logger.info('Redis disconnected');
        }
    }
}

export default new RedisClient();
