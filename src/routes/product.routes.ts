import { Router } from 'express';
import { query } from 'express-validator';
import productController from '../controllers/product.controller';

const router = Router();

/**
 * GET /products - List products with pagination and filters
 */
router.get(
    '/',
    [
        query('cursor').optional().isString(),
        query('limit').optional().isInt({ min: 1, max: 100 }),
        query('sortBy').optional().isIn(['price', 'created_at', 'name']),
        query('sortOrder').optional().isIn(['ASC', 'DESC']),
        query('category').optional().isString(),
        query('minPrice').optional().isFloat({ min: 0 }),
        query('maxPrice').optional().isFloat({ min: 0 }),
        query('location').optional().isString(),
        query('isOrganic').optional().isBoolean(),
        query('isAvailable').optional().isBoolean(),
        query('search').optional().isString(),
    ],
    productController.getProducts.bind(productController)
);

/**
 * GET /products/search - Search products
 */
router.get('/search', productController.searchProducts.bind(productController));

/**
 * GET /products/stats - Get product statistics
 */
router.get('/stats', productController.getStats.bind(productController));

/**
 * GET /products/:id - Get product by ID
 */
router.get('/:id', productController.getProductById.bind(productController));

export default router;
