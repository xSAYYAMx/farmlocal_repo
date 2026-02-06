# Quick Start Guide

## Prerequisites
- Node.js 18+
- MySQL 8.0+
- Redis 7+

## Option 1: Local Development (Recommended for Testing)

### Step 1: Install Dependencies
```bash
npm install
```

### Step 2: Start MySQL and Redis

**Using Docker (Easiest):**
```bash
docker-compose up -d mysql redis
```

**Or install locally:**
- MySQL: https://dev.mysql.com/downloads/
- Redis: https://redis.io/download

### Step 3: Setup Database
```bash
# Connect to MySQL
mysql -u root -p

# Create database and import schema
mysql -u root -p < src/database/schema.sql
```

### Step 4: Configure Environment
The `.env` file is already created with default values. Update if needed:
```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=password
DB_NAME=farmlokal
```

### Step 5: Seed Database (Optional but Recommended)
```bash
# Seed 10,000 products
npm run seed

# Or seed more for performance testing
npm run seed 100000
```

### Step 6: Start Development Server
```bash
npm run dev
```

The API will be available at `http://localhost:3000`

### Step 7: Test the API
```bash
# Health check
curl http://localhost:3000/api/health

# Get products
curl http://localhost:3000/api/products

# Search products
curl "http://localhost:3000/api/products/search?q=tomato"
```

## Option 2: Full Docker Setup

### Start Everything with Docker
```bash
docker-compose up -d
```

This will start:
- MySQL database
- Redis cache
- Application server

### Seed Database
```bash
docker exec -it farmlokal-app npm run seed
```

### View Logs
```bash
docker-compose logs -f app
```

## Testing the Features

### 1. Product Listing with Filters
```bash
curl "http://localhost:3000/api/products?category=Vegetables&limit=10&sortBy=price&sortOrder=ASC"
```

### 2. Cursor-Based Pagination
```bash
# Get first page
curl "http://localhost:3000/api/products?limit=5" | jq

# Use nextCursor from response for next page
curl "http://localhost:3000/api/products?limit=5&cursor=<nextCursor>" | jq
```

### 3. Full-Text Search
```bash
curl "http://localhost:3000/api/products/search?q=organic&limit=10" | jq
```

### 4. External API Integration (Circuit Breaker Demo)
```bash
# Fetch user data
curl http://localhost:3000/api/external/users/1 | jq

# Check circuit breaker status
curl http://localhost:3000/api/external/circuit-breaker | jq
```

### 5. Webhook Processing (Idempotency Demo)
```bash
# Send webhook event
curl -X POST http://localhost:3000/api/webhooks \
  -H "Content-Type: application/json" \
  -d '{
    "event_id": "evt_test_001",
    "event_type": "product.created",
    "payload": {"product_id": 123, "name": "Test Product"}
  }' | jq

# Send same event again (should return "already processed")
curl -X POST http://localhost:3000/api/webhooks \
  -H "Content-Type: application/json" \
  -d '{
    "event_id": "evt_test_001",
    "event_type": "product.created",
    "payload": {"product_id": 123, "name": "Test Product"}
  }' | jq
```

### 6. OAuth2 Token Caching
```bash
# Get token (will be cached in Redis)
curl http://localhost:3000/api/external/oauth/token | jq

# Check Redis cache
docker exec -it farmlokal-redis redis-cli
> GET oauth2:access_token
> TTL oauth2:access_token
```

## Performance Testing

### Using Apache Bench
```bash
# Install Apache Bench (if not already installed)
# Windows: Download from Apache website
# Mac: brew install httpd
# Linux: sudo apt-get install apache2-utils

# Test product listing
ab -n 1000 -c 10 http://localhost:3000/api/products

# Test with filters
ab -n 1000 -c 10 "http://localhost:3000/api/products?category=Vegetables&limit=20"
```

### Expected Performance
With 100K products:
- Product listing (cached): < 10ms
- Product listing (uncached): < 100ms
- Search: < 50ms
- Get by ID: < 5ms

## Monitoring

### Application Logs
```bash
# Combined logs
tail -f logs/combined.log

# Error logs only
tail -f logs/error.log
```

### Redis Monitoring
```bash
docker exec -it farmlokal-redis redis-cli

# View all keys
> KEYS *

# Check cache hit rate
> INFO stats

# Monitor commands in real-time
> MONITOR
```

### MySQL Monitoring
```bash
docker exec -it farmlokal-mysql mysql -u root -p

# Check product count
> USE farmlokal;
> SELECT COUNT(*) FROM products;

# View indexes
> SHOW INDEX FROM products;

# Analyze query performance
> EXPLAIN SELECT * FROM products WHERE category = 'Vegetables' ORDER BY price ASC LIMIT 20;
```

## Troubleshooting

### Port Already in Use
```bash
# Find process using port 3000
netstat -ano | findstr :3000

# Kill the process (Windows)
taskkill /PID <PID> /F
```

### Database Connection Error
```bash
# Check if MySQL is running
docker ps | grep mysql

# Check MySQL logs
docker logs farmlokal-mysql

# Restart MySQL
docker-compose restart mysql
```

### Redis Connection Error
```bash
# Check if Redis is running
docker ps | grep redis

# Test Redis connection
docker exec -it farmlokal-redis redis-cli ping

# Restart Redis
docker-compose restart redis
```

### TypeScript Compilation Errors
```bash
# Clean and rebuild
rm -rf dist node_modules
npm install
npm run build
```

## Next Steps

1. **Configure OAuth2**: Set up a GitHub OAuth App or use another OAuth2 provider
2. **Deploy to Render**: Follow DEPLOYMENT.md
3. **Load Testing**: Seed 1M+ products and test performance
4. **Monitoring**: Set up application monitoring (e.g., New Relic, DataDog)

## Useful Commands

```bash
# Development
npm run dev              # Start dev server with hot reload
npm run build            # Build TypeScript
npm start                # Start production server
npm run seed             # Seed database with products

# Docker
docker-compose up -d     # Start all services
docker-compose down      # Stop all services
docker-compose logs -f   # View logs
docker-compose restart   # Restart services

# Database
npm run seed 10000       # Seed 10K products
npm run seed 100000      # Seed 100K products
npm run seed 1000000     # Seed 1M products
```

## API Endpoints Summary

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/health` | GET | Health check |
| `/api/products` | GET | List products with filters |
| `/api/products/:id` | GET | Get product by ID |
| `/api/products/search` | GET | Search products |
| `/api/products/stats` | GET | Product statistics |
| `/api/webhooks` | POST | Receive webhook events |
| `/api/webhooks/retry` | POST | Retry failed webhooks |
| `/api/external/users/:id` | GET | External API demo |
| `/api/external/posts` | GET | External API demo |
| `/api/external/circuit-breaker` | GET | Circuit breaker stats |
| `/api/external/oauth/token` | GET | OAuth2 token status |

## Support

For issues or questions:
1. Check the logs: `logs/combined.log` and `logs/error.log`
2. Review the documentation: `README.md`, `ARCHITECTURE.md`, `API_EXAMPLES.md`
3. Check Docker status: `docker-compose ps`
