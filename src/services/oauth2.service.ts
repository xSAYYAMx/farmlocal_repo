import axios from 'axios';
import { config } from '../config';
import redisClient from '../database/redis';
import logger from '../utils/logger';

interface OAuth2Token {
    access_token: string;
    token_type: string;
    expires_in: number;
    scope?: string;
}

class OAuth2Service {
    private readonly CACHE_KEY = 'oauth2:access_token';
    private tokenRefreshPromise: Promise<string> | null = null;

    /**
     * Get access token with Redis caching and concurrent request handling
     */
    async getAccessToken(): Promise<string> {
        try {
            // Try to get from cache first
            const cachedToken = await redisClient.get(this.CACHE_KEY);
            if (cachedToken) {
                logger.debug('OAuth2 token retrieved from cache');
                return cachedToken;
            }

            // Handle concurrent requests - only one token refresh at a time
            if (this.tokenRefreshPromise) {
                logger.debug('Token refresh already in progress, waiting...');
                return await this.tokenRefreshPromise;
            }

            // Start token refresh
            this.tokenRefreshPromise = this.refreshToken();

            try {
                const token = await this.tokenRefreshPromise;
                return token;
            } finally {
                this.tokenRefreshPromise = null;
            }
        } catch (error) {
            logger.error('Error getting OAuth2 access token:', error);
            throw new Error('Failed to obtain access token');
        }
    }

    /**
     * Refresh OAuth2 token using client credentials flow
     */
    private async refreshToken(): Promise<string> {
        try {
            logger.info('Refreshing OAuth2 access token...');

            const response = await axios.post<OAuth2Token>(
                config.oauth.tokenUrl,
                {
                    grant_type: 'client_credentials',
                    client_id: config.oauth.clientId,
                    client_secret: config.oauth.clientSecret,
                    scope: config.oauth.scope,
                },
                {
                    headers: {
                        'Content-Type': 'application/json',
                        'Accept': 'application/json',
                    },
                    timeout: 10000,
                }
            );

            const { access_token, expires_in } = response.data;

            // Cache token with TTL (use 90% of expires_in to refresh before expiry)
            const cacheTtl = expires_in ? Math.floor(expires_in * 0.9) : config.cache.tokenTtl;
            await redisClient.set(this.CACHE_KEY, access_token, cacheTtl);

            logger.info(`OAuth2 token refreshed and cached for ${cacheTtl}s`);
            return access_token;
        } catch (error) {
            if (axios.isAxiosError(error)) {
                logger.error('OAuth2 token refresh failed:', {
                    status: error.response?.status,
                    data: error.response?.data,
                });
            }
            throw error;
        }
    }

    /**
     * Invalidate cached token (useful for testing or forced refresh)
     */
    async invalidateToken(): Promise<void> {
        await redisClient.del(this.CACHE_KEY);
        logger.info('OAuth2 token invalidated');
    }

    /**
     * Make authenticated request to external API
     */
    async makeAuthenticatedRequest<T = any>(
        url: string,
        options: any = {}
    ): Promise<T> {
        const token = await this.getAccessToken();

        const response = await axios({
            url,
            ...options,
            headers: {
                ...options.headers,
                Authorization: `Bearer ${token}`,
            },
        });

        return response.data;
    }
}

export default new OAuth2Service();
