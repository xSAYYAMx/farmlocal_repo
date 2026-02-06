import { Router } from 'express';
import externalApiController from '../controllers/externalApi.controller';

const router = Router();

/**
 * GET /api/external/users/:id - Fetch user from external API
 */
router.get('/users/:id', externalApiController.getUser.bind(externalApiController));

/**
 * GET /api/external/posts - Fetch posts from external API
 */
router.get('/posts', externalApiController.getPosts.bind(externalApiController));

/**
 * GET /api/external/circuit-breaker - Get circuit breaker stats
 */
router.get('/circuit-breaker', externalApiController.getCircuitBreakerStats.bind(externalApiController));

/**
 * GET /api/oauth/token - Get OAuth2 token
 */
router.get('/oauth/token', externalApiController.getToken.bind(externalApiController));

export default router;
