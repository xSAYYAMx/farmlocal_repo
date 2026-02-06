import express, { Application } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { config } from './config';
import routes from './routes';
import { apiLimiter } from './middleware/rateLimiter';
import { errorHandler, notFoundHandler, requestLogger } from './middleware/errorHandler';

class App {
    public app: Application;

    constructor() {
        this.app = express();
        this.initializeMiddlewares();
        this.initializeRoutes();
        this.initializeErrorHandling();
    }

    private initializeMiddlewares(): void {
        // Security
        this.app.use(helmet());
        this.app.use(cors());

        // Body parsing
        this.app.use(express.json());
        this.app.use(express.urlencoded({ extended: true }));

        // Request logging
        this.app.use(requestLogger);

        // Rate limiting
        this.app.use('/api', apiLimiter);
    }

    private initializeRoutes(): void {
        // Mount API routes
        this.app.use('/api', routes);

        // Root endpoint
        this.app.get('/', (req, res) => {
            res.json({
                success: true,
                message: 'Welcome to FarmLokal API',
                version: '1.0.0',
                documentation: '/api/health',
            });
        });
    }

    private initializeErrorHandling(): void {
        // 404 handler
        this.app.use(notFoundHandler);

        // Global error handler
        this.app.use(errorHandler);
    }

    public getApp(): Application {
        return this.app;
    }
}

export default new App().getApp();
