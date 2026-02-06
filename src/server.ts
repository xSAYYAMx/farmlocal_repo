import app from './app';
import { config } from './config';
import database from './database';
import redisClient from './database/redis';
import logger from './utils/logger';

/**
 * Initialize database connections and start server
 */
async function startServer(): Promise<void> {
    try {
        // Connect to MySQL
        await database.connect();
        logger.info('Database connected successfully');

        // Connect to Redis
        await redisClient.connect();
        logger.info('Redis connected successfully');

        // Start Express server
        const server = app.listen(config.server.port, () => {
            logger.info(`Server running on port ${config.server.port}`);
            logger.info(`Environment: ${config.server.env}`);
            logger.info(`API available at http://localhost:${config.server.port}/api`);
        });

        // Graceful shutdown
        const gracefulShutdown = async (signal: string) => {
            logger.info(`${signal} received, shutting down gracefully...`);

            server.close(async () => {
                logger.info('HTTP server closed');

                try {
                    await database.disconnect();
                    await redisClient.disconnect();
                    logger.info('Database connections closed');
                    process.exit(0);
                } catch (error) {
                    logger.error('Error during shutdown:', error);
                    process.exit(1);
                }
            });

            // Force shutdown after 10 seconds
            setTimeout(() => {
                logger.error('Forced shutdown after timeout');
                process.exit(1);
            }, 10000);
        };

        process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
        process.on('SIGINT', () => gracefulShutdown('SIGINT'));
    } catch (error) {
        logger.error('Failed to start server:', error);
        process.exit(1);
    }
}

// Start the server
startServer();
