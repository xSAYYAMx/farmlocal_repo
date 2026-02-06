import logger from '../utils/logger';

enum CircuitState {
    CLOSED = 'CLOSED',
    OPEN = 'OPEN',
    HALF_OPEN = 'HALF_OPEN',
}

interface CircuitBreakerOptions {
    threshold: number; // Number of failures before opening circuit
    timeout: number; // Time to keep circuit open (ms)
    resetTimeout: number; // Time to wait before attempting half-open (ms)
}

/**
 * Circuit Breaker pattern implementation for external API reliability
 * Prevents cascading failures by failing fast when external service is down
 */
export class CircuitBreaker {
    private state: CircuitState = CircuitState.CLOSED;
    private failureCount: number = 0;
    private lastFailureTime: number = 0;
    private nextAttemptTime: number = 0;

    constructor(
        private name: string,
        private options: CircuitBreakerOptions
    ) { }

    async execute<T>(fn: () => Promise<T>): Promise<T> {
        // Check if circuit is open
        if (this.state === CircuitState.OPEN) {
            if (Date.now() < this.nextAttemptTime) {
                const error = new Error(`Circuit breaker is OPEN for ${this.name}`);
                logger.warn(`Circuit breaker ${this.name} rejected request - circuit is OPEN`);
                throw error;
            }
            // Try half-open state
            this.state = CircuitState.HALF_OPEN;
            logger.info(`Circuit breaker ${this.name} entering HALF_OPEN state`);
        }

        try {
            const result = await fn();
            this.onSuccess();
            return result;
        } catch (error) {
            this.onFailure();
            throw error;
        }
    }

    private onSuccess(): void {
        if (this.state === CircuitState.HALF_OPEN) {
            logger.info(`Circuit breaker ${this.name} closing - service recovered`);
        }
        this.failureCount = 0;
        this.state = CircuitState.CLOSED;
    }

    private onFailure(): void {
        this.failureCount++;
        this.lastFailureTime = Date.now();

        logger.warn(`Circuit breaker ${this.name} failure count: ${this.failureCount}/${this.options.threshold}`);

        if (this.failureCount >= this.options.threshold) {
            this.state = CircuitState.OPEN;
            this.nextAttemptTime = Date.now() + this.options.resetTimeout;
            logger.error(`Circuit breaker ${this.name} OPENED - too many failures`);
        }
    }

    getState(): CircuitState {
        return this.state;
    }

    getStats() {
        return {
            name: this.name,
            state: this.state,
            failureCount: this.failureCount,
            lastFailureTime: this.lastFailureTime,
            nextAttemptTime: this.nextAttemptTime,
        };
    }

    reset(): void {
        this.state = CircuitState.CLOSED;
        this.failureCount = 0;
        this.lastFailureTime = 0;
        this.nextAttemptTime = 0;
        logger.info(`Circuit breaker ${this.name} manually reset`);
    }
}
