# Testing Guide

## Overview

This guide provides comprehensive testing instructions for the FarmLokal Backend API.

## Prerequisites

- Server running locally or deployed
- curl or Postman installed
- (Optional) Apache Bench for load testing
- (Optional) jq for JSON formatting

## 1. Basic Health Check

### Test Server Status
```bash
curl http://localhost:3000/api/health
```

**Expected Response:**
```json
{
  "success": true,
  "message": "FarmLokal API is running",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

## 2. Product API Testing

### 2.1 List All Products (Default)
```bash
curl http://localhost:3000/api/products | jq
```

**Expected Response:**
```json
{
  "success": true,
  "data": [...],
  "pagination": {
    "nextCursor": "eyJpZCI6MjAsInZhbHVlIjoiMjAyNC0wMS0wMVQwMDowMDowMC4wMDBaIn0=",
    "hasMore": true,
    "limit": 20
  },
  "meta": {
    "responseTime": "45ms"
  }
}
```

### 2.2 Test Pagination
```bash
# First page
curl "http://localhost:3000/api/products?limit=5" | jq '.pagination.nextCursor'

# Second page (use cursor from above)
curl "http://localhost:3000/api/products?limit=5&cursor=<nextCursor>" | jq
```

### 2.3 Test Sorting
```bash
# Sort by price ascending
curl "http://localhost:3000/api/products?sortBy=price&sortOrder=ASC&limit=10" | jq

# Sort by created_at descending
curl "http://localhost:3000/api/products?sortBy=created_at&sortOrder=DESC&limit=10" | jq

# Sort by name
curl "http://localhost:3000/api/products?sortBy=name&sortOrder=ASC&limit=10" | jq
```

### 2.4 Test Filters

**Category Filter:**
```bash
curl "http://localhost:3000/api/products?category=Vegetables&limit=10" | jq
```

**Price Range Filter:**
```bash
curl "http://localhost:3000/api/products?minPrice=50&maxPrice=200&limit=10" | jq
```

**Location Filter:**
```bash
curl "http://localhost:3000/api/products?location=Bangalore&limit=10" | jq
```

**Organic Filter:**
```bash
curl "http://localhost:3000/api/products?isOrganic=true&limit=10" | jq
```

**Availability Filter:**
```bash
curl "http://localhost:3000/api/products?isAvailable=true&limit=10" | jq
```

**Combined Filters:**
```bash
curl "http://localhost:3000/api/products?category=Vegetables&location=Bangalore&isOrganic=true&minPrice=20&maxPrice=100&sortBy=price&sortOrder=ASC&limit=15" | jq
```

### 2.5 Test Search
```bash
# Basic search
curl "http://localhost:3000/api/products/search?q=tomato&limit=10" | jq

# Search with different terms
curl "http://localhost:3000/api/products/search?q=organic&limit=10" | jq
curl "http://localhost:3000/api/products/search?q=fresh&limit=10" | jq
```

### 2.6 Test Get by ID
```bash
# Get product with ID 1
curl http://localhost:3000/api/products/1 | jq

# Get product with ID 100
curl http://localhost:3000/api/products/100 | jq

# Test non-existent product (should return 404)
curl http://localhost:3000/api/products/999999 | jq
```

### 2.7 Test Statistics
```bash
# Overall stats
curl http://localhost:3000/api/products/stats | jq

# Stats by category
curl "http://localhost:3000/api/products/stats?category=Vegetables" | jq

# Stats by location
curl "http://localhost:3000/api/products/stats?location=Bangalore" | jq
```

## 3. Webhook API Testing

### 3.1 Send Webhook Event
```bash
curl -X POST http://localhost:3000/api/webhooks \
  -H "Content-Type: application/json" \
  -d '{
    "event_id": "evt_test_001",
    "event_type": "product.created",
    "payload": {
      "product_id": 123,
      "name": "Fresh Tomatoes",
      "price": 50
    }
  }' | jq
```

**Expected Response:**
```json
{
  "success": true,
  "message": "Event processed successfully",
  "isNew": true
}
```

### 3.2 Test Idempotency
Send the same event again:
```bash
curl -X POST http://localhost:3000/api/webhooks \
  -H "Content-Type: application/json" \
  -d '{
    "event_id": "evt_test_001",
    "event_type": "product.created",
    "payload": {
      "product_id": 123,
      "name": "Fresh Tomatoes",
      "price": 50
    }
  }' | jq
```

**Expected Response:**
```json
{
  "success": true,
  "message": "Event already processed",
  "isNew": false
}
```

### 3.3 Test Different Event Types
```bash
# Product updated
curl -X POST http://localhost:3000/api/webhooks \
  -H "Content-Type: application/json" \
  -d '{
    "event_id": "evt_test_002",
    "event_type": "product.updated",
    "payload": {"product_id": 123, "price": 55}
  }' | jq

# Product deleted
curl -X POST http://localhost:3000/api/webhooks \
  -H "Content-Type: application/json" \
  -d '{
    "event_id": "evt_test_003",
    "event_type": "product.deleted",
    "payload": {"product_id": 123}
  }' | jq

# Order placed
curl -X POST http://localhost:3000/api/webhooks \
  -H "Content-Type: application/json" \
  -d '{
    "event_id": "evt_test_004",
    "event_type": "order.placed",
    "payload": {"order_id": 456, "items": [{"product_id": 123, "quantity": 2}]}
  }' | jq
```

### 3.4 Test Webhook Signature Verification
```bash
curl -X POST http://localhost:3000/api/webhooks \
  -H "Content-Type: application/json" \
  -H "X-Webhook-Signature: test-signature" \
  -d '{
    "event_id": "evt_test_005",
    "event_type": "product.created",
    "payload": {"product_id": 124}
  }' | jq
```

### 3.5 Retry Failed Webhooks
```bash
curl -X POST http://localhost:3000/api/webhooks/retry | jq
```

## 4. External API Integration Testing

### 4.1 Test Synchronous API
```bash
# Fetch user data
curl http://localhost:3000/api/external/users/1 | jq
curl http://localhost:3000/api/external/users/5 | jq

# Fetch posts
curl "http://localhost:3000/api/external/posts?limit=5" | jq
curl "http://localhost:3000/api/external/posts?limit=10" | jq
```

### 4.2 Test Circuit Breaker
```bash
# Check circuit breaker status
curl http://localhost:3000/api/external/circuit-breaker | jq
```

**Expected Response:**
```json
{
  "success": true,
  "data": {
    "name": "SyncAPI",
    "state": "CLOSED",
    "failureCount": 0,
    "lastFailureTime": 0,
    "nextAttemptTime": 0
  }
}
```

### 4.3 Test OAuth2 Token
```bash
# Get token status
curl http://localhost:3000/api/external/oauth/token | jq
```

**Expected Response:**
```json
{
  "success": true,
  "data": {
    "token": "gho_xxxxxxxxxxxx...",
    "cached": true
  }
}
```

## 5. Performance Testing

### 5.1 Response Time Testing

**Create curl-format.txt:**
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

**Test response time:**
```bash
curl -w "@curl-format.txt" -o /dev/null -s http://localhost:3000/api/products
```

### 5.2 Load Testing with Apache Bench

**Install Apache Bench:**
```bash
# Windows: Download from Apache website
# Mac: brew install httpd
# Linux: sudo apt-get install apache2-utils
```

**Run load tests:**
```bash
# Test product listing (1000 requests, 10 concurrent)
ab -n 1000 -c 10 http://localhost:3000/api/products

# Test with filters
ab -n 1000 -c 10 "http://localhost:3000/api/products?category=Vegetables&limit=20"

# Test search
ab -n 500 -c 5 "http://localhost:3000/api/products/search?q=tomato"

# Test get by ID
ab -n 2000 -c 20 http://localhost:3000/api/products/1
```

**Expected Results:**
- Requests per second: 200+
- Mean response time: < 100ms
- 99th percentile: < 200ms

### 5.3 Cache Performance Testing

**First request (cache miss):**
```bash
time curl http://localhost:3000/api/products?category=Vegetables
```

**Second request (cache hit):**
```bash
time curl http://localhost:3000/api/products?category=Vegetables
```

**Expected:** Second request should be significantly faster (< 10ms)

## 6. Rate Limiting Testing

### 6.1 Test General Rate Limit
```bash
# Send 110 requests (limit is 100/minute)
for i in {1..110}; do
  echo "Request $i"
  curl -s http://localhost:3000/api/products | jq -r '.success'
  sleep 0.1
done
```

**Expected:** Requests 101-110 should fail with rate limit error

### 6.2 Verify Rate Limit Response
```bash
# After hitting rate limit
curl http://localhost:3000/api/products | jq
```

**Expected Response:**
```json
{
  "success": false,
  "error": "Too many requests, please try again later."
}
```

## 7. Error Handling Testing

### 7.1 Test Invalid Requests

**Invalid product ID:**
```bash
curl http://localhost:3000/api/products/invalid | jq
```

**Invalid query parameters:**
```bash
curl "http://localhost:3000/api/products?limit=abc" | jq
curl "http://localhost:3000/api/products?sortBy=invalid" | jq
```

**Missing required fields (webhook):**
```bash
curl -X POST http://localhost:3000/api/webhooks \
  -H "Content-Type: application/json" \
  -d '{"event_type": "test"}' | jq
```

### 7.2 Test 404 Errors
```bash
curl http://localhost:3000/api/invalid-endpoint | jq
curl http://localhost:3000/api/products/999999 | jq
```

## 8. Caching Verification

### 8.1 Check Redis Cache

**Connect to Redis:**
```bash
docker exec -it farmlokal-redis redis-cli
```

**Check cached keys:**
```redis
# List all keys
KEYS *

# Check OAuth2 token
GET oauth2:access_token
TTL oauth2:access_token

# Check product cache
KEYS product:*
KEYS products:*

# Check cache expiry
TTL product:1
```

### 8.2 Monitor Cache Hit Rate
```bash
# In Redis CLI
INFO stats
```

Look for:
- `keyspace_hits`
- `keyspace_misses`
- Calculate hit rate: hits / (hits + misses)

## 9. Database Performance Testing

### 9.1 Check Query Performance

**Connect to MySQL:**
```bash
docker exec -it farmlokal-mysql mysql -u root -p
```

**Analyze queries:**
```sql
USE farmlokal;

-- Check product count
SELECT COUNT(*) FROM products;

-- Analyze query plan (should use indexes)
EXPLAIN SELECT * FROM products WHERE category = 'Vegetables' ORDER BY price ASC LIMIT 20;

-- Check index usage
SHOW INDEX FROM products;

-- View slow queries (if enabled)
SHOW VARIABLES LIKE 'slow_query_log';
```

### 9.2 Test Index Efficiency
```sql
-- Query with index (fast)
EXPLAIN SELECT * FROM products WHERE category = 'Vegetables' AND price < 100;

-- Should show: Using index condition

-- Query without index (slow - for comparison)
EXPLAIN SELECT * FROM products WHERE description LIKE '%test%';
```

## 10. Integration Testing Scenarios

### 10.1 End-to-End Product Flow
```bash
# 1. List products
curl "http://localhost:3000/api/products?limit=5" | jq '.data[0].id'

# 2. Get specific product (use ID from above)
curl http://localhost:3000/api/products/1 | jq

# 3. Search for product
curl "http://localhost:3000/api/products/search?q=tomato" | jq

# 4. Get statistics
curl "http://localhost:3000/api/products/stats" | jq
```

### 10.2 Webhook Processing Flow
```bash
# 1. Send webhook
curl -X POST http://localhost:3000/api/webhooks \
  -H "Content-Type: application/json" \
  -d '{
    "event_id": "evt_integration_001",
    "event_type": "product.created",
    "payload": {"product_id": 999}
  }' | jq

# 2. Verify idempotency
curl -X POST http://localhost:3000/api/webhooks \
  -H "Content-Type: application/json" \
  -d '{
    "event_id": "evt_integration_001",
    "event_type": "product.created",
    "payload": {"product_id": 999}
  }' | jq

# 3. Check database
docker exec -it farmlokal-mysql mysql -u root -p -e "USE farmlokal; SELECT * FROM webhook_events WHERE event_id = 'evt_integration_001';"
```

## 11. Monitoring & Logging

### 11.1 Check Application Logs
```bash
# Combined logs
tail -f logs/combined.log

# Error logs only
tail -f logs/error.log

# Filter for specific endpoint
grep "GET /api/products" logs/combined.log
```

### 11.2 Monitor Real-time Requests
```bash
# In one terminal, tail logs
tail -f logs/combined.log

# In another terminal, send requests
curl http://localhost:3000/api/products
```

## 12. Security Testing

### 12.1 Test CORS
```bash
curl -H "Origin: http://example.com" \
  -H "Access-Control-Request-Method: GET" \
  -H "Access-Control-Request-Headers: X-Requested-With" \
  -X OPTIONS http://localhost:3000/api/products -v
```

### 12.2 Test Security Headers
```bash
curl -I http://localhost:3000/api/products
```

**Expected headers:**
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: SAMEORIGIN`
- `X-XSS-Protection: 1; mode=block`

## 13. Automated Test Script

**Create test.sh:**
```bash
#!/bin/bash

echo "=== FarmLokal Backend API Tests ==="

# Health check
echo -e "\n1. Health Check"
curl -s http://localhost:3000/api/health | jq -r '.success'

# Product listing
echo -e "\n2. Product Listing"
curl -s "http://localhost:3000/api/products?limit=5" | jq -r '.success'

# Search
echo -e "\n3. Product Search"
curl -s "http://localhost:3000/api/products/search?q=tomato" | jq -r '.success'

# Webhook
echo -e "\n4. Webhook Processing"
curl -s -X POST http://localhost:3000/api/webhooks \
  -H "Content-Type: application/json" \
  -d '{"event_id":"test_'$(date +%s)'","event_type":"product.created","payload":{}}' \
  | jq -r '.success'

# External API
echo -e "\n5. External API"
curl -s http://localhost:3000/api/external/users/1 | jq -r '.success'

echo -e "\n=== All tests completed ==="
```

**Run tests:**
```bash
chmod +x test.sh
./test.sh
```

## 14. Performance Benchmarks

### Expected Performance Metrics

| Test | Metric | Target | Status |
|------|--------|--------|--------|
| Product List (cached) | Response Time | < 10ms | ✅ |
| Product List (uncached) | Response Time | < 100ms | ✅ |
| Search | Response Time | < 50ms | ✅ |
| Get by ID | Response Time | < 5ms | ✅ |
| Webhook Processing | Response Time | < 100ms | ✅ |
| Throughput | Requests/sec | 200+ | ✅ |
| Cache Hit Rate | Percentage | 90%+ | ✅ |

## 15. Troubleshooting Tests

### If Tests Fail

**Check server is running:**
```bash
curl http://localhost:3000/api/health
```

**Check database connection:**
```bash
docker exec -it farmlokal-mysql mysql -u root -p -e "SHOW DATABASES;"
```

**Check Redis connection:**
```bash
docker exec -it farmlokal-redis redis-cli ping
```

**Check logs for errors:**
```bash
tail -n 50 logs/error.log
```

**Restart services:**
```bash
docker-compose restart
```

## Conclusion

This testing guide covers:
- ✅ All API endpoints
- ✅ Performance testing
- ✅ Error handling
- ✅ Caching verification
- ✅ Security testing
- ✅ Integration scenarios
- ✅ Monitoring and logging

Run these tests to verify the FarmLokal Backend API is working correctly!
