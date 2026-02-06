import axios, { AxiosRequestConfig } from 'axios';
import { config } from '../config';
import { CircuitBreaker } from '../utils/circuitBreaker';
import logger from '../utils/logger';
import redisClient from '../database/redis';

/**
 * Synchronous External API Service with:
 * - Timeout handling
 * - Retry logic with exponential backoff
 * - Circuit breaker pattern
 * - Response caching
 */
class SyncApiService {
    private circuitBreaker: CircuitBreaker;
    private readonly MAX_RETRIES = 3;
    private readonly INITIAL_RETRY_DELAY = 1000; // 1 second

    constructor() {
        this.circuitBreaker = new CircuitBreaker('SyncAPI', {
            threshold: config.circuitBreaker.threshold,
            timeout: config.circuitBreaker.timeout,
            resetTimeout: config.circuitBreaker.resetTimeout,
        });
    }

    /**
     * Fetch data from external API with retries and circuit breaker
     */
    async fetchData<T = any>(
        endpoint: string,
        options: AxiosRequestConfig = {}
    ): Promise<T> {
        const cacheKey = `sync_api:${endpoint}`;

        // Check cache first
        const cached = await redisClient.get(cacheKey);
        if (cached) {
            logger.debug(`Cache hit for ${endpoint}`);
            return JSON.parse(cached);
        }

        // Execute with circuit breaker
        const data = await this.circuitBreaker.execute(async () => {
            return await this.fetchWithRetry<T>(endpoint, options);
        });

        // Cache successful response
        await redisClient.set(cacheKey, JSON.stringify(data), config.cache.ttl);

        return data;
    }

    /**
     * Fetch with retry logic and exponential backoff
     */
    private async fetchWithRetry<T>(
        endpoint: string,
        options: AxiosRequestConfig,
        attempt: number = 1
    ): Promise<T> {
        try {
            const url = `${config.externalApi.syncApiUrl}${endpoint}`;
            logger.info(`Fetching from sync API: ${url} (attempt ${attempt})`);

            const response = await axios({
                url,
                method: options.method || 'GET',
                timeout: config.externalApi.syncApiTimeout,
                ...options,
            });

            logger.info(`Sync API request successful: ${endpoint}`);
            return response.data;
        } catch (error) {
            if (axios.isAxiosError(error)) {
                const isTimeout = error.code === 'ECONNABORTED';
                const isServerError = error.response && error.response.status >= 500;
                const shouldRetry = (isTimeout || isServerError) && attempt < this.MAX_RETRIES;

                if (shouldRetry) {
                    const delay = this.INITIAL_RETRY_DELAY * Math.pow(2, attempt - 1);
                    logger.warn(
                        `Sync API request failed (attempt ${attempt}/${this.MAX_RETRIES}), retrying in ${delay}ms...`,
                        { error: error.message }
                    );
                    await this.sleep(delay);
                    return this.fetchWithRetry<T>(endpoint, options, attempt + 1);
                }

                logger.error(`Sync API request failed after ${attempt} attempts:`, {
                    endpoint,
                    status: error.response?.status,
                    message: error.message,
                });
            }
            throw error;
        }
    }

    /**
     * Example: Fetch user data from JSONPlaceholder
     */
    async getUserData(userId: number): Promise<any> {
        return this.fetchData(`/users/${userId}`);
    }

    /**
     * Example: Fetch posts
     */
    async getPosts(limit: number = 10): Promise<any[]> {
        return this.fetchData(`/posts?_limit=${limit}`);
    }

    /**
     * Get circuit breaker stats
     */
    getCircuitBreakerStats() {
        return this.circuitBreaker.getStats();
    }

    private sleep(ms: number): Promise<void> {
        return new Promise((resolve) => setTimeout(resolve, ms));
    }
}

export default new SyncApiService();
