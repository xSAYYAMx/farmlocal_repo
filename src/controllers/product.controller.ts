import { Request, Response } from 'express';
import { validationResult } from 'express-validator';
import productService from '../services/product.service';
import logger from '../utils/logger';

class ProductController {
    /**
     * GET /products - List products with pagination, sorting, and filters
     */
    async getProducts(req: Request, res: Response): Promise<void> {
        try {
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                res.status(400).json({ errors: errors.array() });
                return;
            }

            const {
                cursor,
                limit,
                sortBy,
                sortOrder,
                category,
                minPrice,
                maxPrice,
                location,
                isOrganic,
                isAvailable,
                search,
            } = req.query;

            const options = {
                cursor: cursor as string,
                limit: limit ? parseInt(limit as string, 10) : undefined,
                sortBy: sortBy as 'price' | 'created_at' | 'name',
                sortOrder: sortOrder as 'ASC' | 'DESC',
                filters: {
                    category: category as string,
                    minPrice: minPrice ? parseFloat(minPrice as string) : undefined,
                    maxPrice: maxPrice ? parseFloat(maxPrice as string) : undefined,
                    location: location as string,
                    isOrganic: isOrganic === 'true' ? true : isOrganic === 'false' ? false : undefined,
                    isAvailable: isAvailable === 'true' ? true : isAvailable === 'false' ? false : undefined,
                    search: search as string,
                },
            };

            const startTime = Date.now();
            const result = await productService.getProducts(options);
            const responseTime = Date.now() - startTime;

            logger.info(`GET /products responded in ${responseTime}ms`);

            res.json({
                success: true,
                data: result.products,
                pagination: {
                    nextCursor: result.nextCursor,
                    hasMore: result.hasMore,
                    limit: options.limit || 20,
                },
                meta: {
                    responseTime: `${responseTime}ms`,
                },
            });
        } catch (error) {
            logger.error('Error in getProducts:', error);
            res.status(500).json({
                success: false,
                error: 'Internal server error',
            });
        }
    }

    /**
     * GET /products/:id - Get product by ID
     */
    async getProductById(req: Request, res: Response): Promise<void> {
        try {
            const { id } = req.params;
            const productId = parseInt(id, 10);

            if (isNaN(productId)) {
                res.status(400).json({
                    success: false,
                    error: 'Invalid product ID',
                });
                return;
            }

            const product = await productService.getProductById(productId);

            if (!product) {
                res.status(404).json({
                    success: false,
                    error: 'Product not found',
                });
                return;
            }

            res.json({
                success: true,
                data: product,
            });
        } catch (error) {
            logger.error('Error in getProductById:', error);
            res.status(500).json({
                success: false,
                error: 'Internal server error',
            });
        }
    }

    /**
     * GET /products/search - Search products
     */
    async searchProducts(req: Request, res: Response): Promise<void> {
        try {
            const { q, limit } = req.query;

            if (!q) {
                res.status(400).json({
                    success: false,
                    error: 'Search query is required',
                });
                return;
            }

            const searchLimit = limit ? parseInt(limit as string, 10) : 20;
            const products = await productService.searchProducts(q as string, searchLimit);

            res.json({
                success: true,
                data: products,
                meta: {
                    query: q,
                    count: products.length,
                },
            });
        } catch (error) {
            logger.error('Error in searchProducts:', error);
            res.status(500).json({
                success: false,
                error: 'Internal server error',
            });
        }
    }

    /**
     * GET /products/stats - Get product statistics
     */
    async getStats(req: Request, res: Response): Promise<void> {
        try {
            const { category, location } = req.query;

            const filters = {
                category: category as string,
                location: location as string,
            };

            const count = await productService.getProductCount(filters);

            res.json({
                success: true,
                data: {
                    totalProducts: count,
                    filters,
                },
            });
        } catch (error) {
            logger.error('Error in getStats:', error);
            res.status(500).json({
                success: false,
                error: 'Internal server error',
            });
        }
    }
}

export default new ProductController();
