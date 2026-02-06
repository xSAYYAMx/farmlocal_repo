# FarmLokal Backend - API Examples

## Setup
Make sure the server is running:
```bash
npm run dev
```

## 1. Health Check
```bash
curl http://localhost:3000/api/health
```

## 2. Product Endpoints

### List all products (default pagination)
```bash
curl http://localhost:3000/api/products
```

### List products with filters
```bash
curl "http://localhost:3000/api/products?category=Vegetables&limit=10&sortBy=price&sortOrder=ASC"
```

### Search for organic products in Bangalore
```bash
curl "http://localhost:3000/api/products?location=Bangalore&isOrganic=true&limit=20"
```

### Price range filter
```bash
curl "http://localhost:3000/api/products?minPrice=50&maxPrice=200&sortBy=price"
```

### Full-text search
```bash
curl "http://localhost:3000/api/products/search?q=tomato&limit=10"
```

### Get product by ID
```bash
curl http://localhost:3000/api/products/1
```

### Get product statistics
```bash
curl "http://localhost:3000/api/products/stats?category=Vegetables"
```

### Cursor-based pagination
```bash
# First page
curl "http://localhost:3000/api/products?limit=10" > page1.json

# Extract nextCursor from response and use it for next page
curl "http://localhost:3000/api/products?limit=10&cursor=<nextCursor>"
```

## 3. External API Integration

### Fetch user data (demonstrates sync API with circuit breaker)
```bash
curl http://localhost:3000/api/external/users/1
```

### Fetch posts
```bash
curl "http://localhost:3000/api/external/posts?limit=5"
```

### Check circuit breaker status
```bash
curl http://localhost:3000/api/external/circuit-breaker
```

### Check OAuth2 token status
```bash
curl http://localhost:3000/api/external/oauth/token
```

## 4. Webhook Endpoints

### Send a webhook event
```bash
curl -X POST http://localhost:3000/api/webhooks \
  -H "Content-Type: application/json" \
  -H "X-Webhook-Signature: test-signature" \
  -d '{
    "event_id": "evt_001",
    "event_type": "product.created",
    "payload": {
      "product_id": 123,
      "name": "Fresh Tomatoes",
      "price": 50
    }
  }'
```

### Send duplicate webhook (tests idempotency)
```bash
curl -X POST http://localhost:3000/api/webhooks \
  -H "Content-Type: application/json" \
  -d '{
    "event_id": "evt_001",
    "event_type": "product.created",
    "payload": {
      "product_id": 123,
      "name": "Fresh Tomatoes",
      "price": 50
    }
  }'
```

### Retry failed webhooks
```bash
curl -X POST http://localhost:3000/api/webhooks/retry
```

## 5. Performance Testing

### Using Apache Bench
```bash
# Test product listing (1000 requests, 10 concurrent)
ab -n 1000 -c 10 http://localhost:3000/api/products

# Test with query parameters
ab -n 1000 -c 10 "http://localhost:3000/api/products?limit=20&category=Vegetables"

# Test search endpoint
ab -n 500 -c 5 "http://localhost:3000/api/products/search?q=tomato"
```

### Using curl with timing
```bash
curl -w "@curl-format.txt" -o /dev/null -s http://localhost:3000/api/products
```

Create `curl-format.txt`:
```
    time_namelookup:  %{time_namelookup}\n
       time_connect:  %{time_connect}\n
    time_appconnect:  %{time_appconnect}\n
   time_pretransfer:  %{time_pretransfer}\n
      time_redirect:  %{time_redirect}\n
 time_starttransfer:  %{time_starttransfer}\n
                    ----------\n
         time_total:  %{time_total}\n
```

## 6. Rate Limiting Test

### Test rate limit (will fail after 100 requests in 1 minute)
```bash
for i in {1..110}; do
  echo "Request $i"
  curl http://localhost:3000/api/products
  sleep 0.1
done
```

## 7. Database Seeding

### Seed 10,000 products
```bash
npm run seed
```

### Seed 100,000 products
```bash
npm run seed 100000
```

### Seed 1,000,000 products (for performance testing)
```bash
npm run seed 1000000
```

## 8. Docker Commands

### Start all services
```bash
docker-compose up -d
```

### View logs
```bash
docker-compose logs -f app
```

### Stop all services
```bash
docker-compose down
```

### Rebuild and restart
```bash
docker-compose down
docker-compose up -d --build
```

## 9. Advanced Queries

### Complex filter combination
```bash
curl "http://localhost:3000/api/products?category=Vegetables&location=Bangalore&isOrganic=true&minPrice=20&maxPrice=100&sortBy=price&sortOrder=ASC&limit=25"
```

### Search with pagination
```bash
curl "http://localhost:3000/api/products?search=fresh&limit=15&sortBy=created_at&sortOrder=DESC"
```

## 10. Monitoring

### Check application logs
```bash
tail -f logs/combined.log
```

### Check error logs
```bash
tail -f logs/error.log
```

### Monitor Redis
```bash
docker exec -it farmlokal-redis redis-cli
> KEYS *
> GET oauth2:access_token
> TTL oauth2:access_token
```

### Monitor MySQL
```bash
docker exec -it farmlokal-mysql mysql -u root -p
> USE farmlokal;
> SELECT COUNT(*) FROM products;
> SHOW INDEX FROM products;
> EXPLAIN SELECT * FROM products WHERE category = 'Vegetables' ORDER BY price ASC LIMIT 20;
```
