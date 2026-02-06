import { Request, Response } from 'express';
import syncApiService from '../services/syncApi.service';
import oauth2Service from '../services/oauth2.service';
import logger from '../utils/logger';

class ExternalApiController {
    /**
     * GET /api/external/users/:id - Fetch user from external API
     */
    async getUser(req: Request, res: Response): Promise<void> {
        try {
            const { id } = req.params;
            const userId = parseInt(id, 10);

            if (isNaN(userId)) {
                res.status(400).json({
                    success: false,
                    error: 'Invalid user ID',
                });
                return;
            }

            const userData = await syncApiService.getUserData(userId);

            res.json({
                success: true,
                data: userData,
            });
        } catch (error) {
            logger.error('Error in getUser:', error);
            res.status(500).json({
                success: false,
                error: 'Failed to fetch user data',
            });
        }
    }

    /**
     * GET /api/external/posts - Fetch posts from external API
     */
    async getPosts(req: Request, res: Response): Promise<void> {
        try {
            const { limit } = req.query;
            const postLimit = limit ? parseInt(limit as string, 10) : 10;

            const posts = await syncApiService.getPosts(postLimit);

            res.json({
                success: true,
                data: posts,
                meta: {
                    count: posts.length,
                },
            });
        } catch (error) {
            logger.error('Error in getPosts:', error);
            res.status(500).json({
                success: false,
                error: 'Failed to fetch posts',
            });
        }
    }

    /**
     * GET /api/external/circuit-breaker - Get circuit breaker stats
     */
    async getCircuitBreakerStats(req: Request, res: Response): Promise<void> {
        try {
            const stats = syncApiService.getCircuitBreakerStats();

            res.json({
                success: true,
                data: stats,
            });
        } catch (error) {
            logger.error('Error in getCircuitBreakerStats:', error);
            res.status(500).json({
                success: false,
                error: 'Failed to fetch circuit breaker stats',
            });
        }
    }

    /**
     * GET /api/oauth/token - Get OAuth2 token (for testing)
     */
    async getToken(req: Request, res: Response): Promise<void> {
        try {
            const token = await oauth2Service.getAccessToken();

            res.json({
                success: true,
                data: {
                    token: token.substring(0, 20) + '...', // Don't expose full token
                    cached: true,
                },
            });
        } catch (error) {
            logger.error('Error in getToken:', error);
            res.status(500).json({
                success: false,
                error: 'Failed to get OAuth2 token',
            });
        }
    }
}

export default new ExternalApiController();
