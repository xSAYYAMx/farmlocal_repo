import dotenv from 'dotenv';

dotenv.config();

export const config = {
    server: {
        port: parseInt(process.env.PORT || '3000', 10),
        env: process.env.NODE_ENV || 'development',
    },
    database: {
        host: process.env.DB_HOST || 'localhost',
        port: parseInt(process.env.DB_PORT || '3306', 10),
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || 'password',
        database: process.env.DB_NAME || 'farmlokal',
        connectionLimit: 10,
        queueLimit: 0,
    },
    redis: {
        host: process.env.REDIS_HOST || 'localhost',
        port: parseInt(process.env.REDIS_PORT || '6379', 10),
        password: process.env.REDIS_PASSWORD || undefined,
    },
    oauth: {
        clientId: process.env.OAUTH_CLIENT_ID || '',
        clientSecret: process.env.OAUTH_CLIENT_SECRET || '',
        tokenUrl: process.env.OAUTH_TOKEN_URL || 'https://github.com/login/oauth/access_token',
        scope: process.env.OAUTH_SCOPE || 'read:user',
    },
    externalApi: {
        syncApiUrl: process.env.SYNC_API_URL || 'https://jsonplaceholder.typicode.com',
        syncApiTimeout: parseInt(process.env.SYNC_API_TIMEOUT || '5000', 10),
        webhookApiUrl: process.env.WEBHOOK_API_URL || 'https://webhook.site',
        webhookSecret: process.env.WEBHOOK_SECRET || 'secret',
    },
    cache: {
        ttl: parseInt(process.env.CACHE_TTL || '300', 10),
        tokenTtl: parseInt(process.env.TOKEN_CACHE_TTL || '3600', 10),
    },
    rateLimit: {
        windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '60000', 10),
        maxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100', 10),
    },
    circuitBreaker: {
        threshold: parseInt(process.env.CIRCUIT_BREAKER_THRESHOLD || '5', 10),
        timeout: parseInt(process.env.CIRCUIT_BREAKER_TIMEOUT || '60000', 10),
        resetTimeout: parseInt(process.env.CIRCUIT_BREAKER_RESET_TIMEOUT || '30000', 10),
    },
};
