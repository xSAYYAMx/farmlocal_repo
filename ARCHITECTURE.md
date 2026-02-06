# FarmLokal Backend - Architecture Documentation

## System Overview

FarmLokal Backend is a high-performance, scalable API system designed to handle 1M+ products with low latency and high reliability.

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                         Client Layer                             │
│                    (Web, Mobile, Partners)                       │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│                      API Gateway Layer                           │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐          │
│  │ Rate Limiter │  │   CORS       │  │   Helmet     │          │
│  │  Middleware  │  │  Middleware  │  │  (Security)  │          │
│  └──────────────┘  └──────────────┘  └──────────────┘          │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│                     Application Layer                            │
│  ┌──────────────────────────────────────────────────────┐       │
│  │                  Express.js Server                    │       │
│  │  ┌────────────┐  ┌────────────┐  ┌────────────┐     │       │
│  │  │  Product   │  │  Webhook   │  │ External   │     │       │
│  │  │ Controller │  │ Controller │  │    API     │     │       │
│  │  └────────────┘  └────────────┘  └────────────┘     │       │
│  └──────────────────────────────────────────────────────┘       │
└────────────────────────┬────────────────────────────────────────┘
                         │
         ┌───────────────┼───────────────┐
         ▼               ▼               ▼
┌─────────────┐  ┌──────────────┐  ┌──────────────┐
│   Service   │  │   Service    │  │   Service    │
│    Layer    │  │    Layer     │  │    Layer     │
│             │  │              │  │              │
│  Product    │  │  Webhook     │  │  OAuth2      │
│  Service    │  │  Service     │  │  Service     │
│             │  │              │  │              │
│  SyncAPI    │  │  Circuit     │  │              │
│  Service    │  │  Breaker     │  │              │
└─────────────┘  └──────────────┘  └──────────────┘
         │               │               │
         └───────────────┼───────────────┘
                         │
         ┌───────────────┼───────────────┐
         ▼               ▼               ▼
┌─────────────┐  ┌──────────────┐  ┌──────────────┐
│    MySQL    │  │    Redis     │  │  External    │
│  Database   │  │    Cache     │  │     APIs     │
│             │  │              │  │              │
│  Products   │  │  Tokens      │  │ JSONPlace-   │
│  Farmers    │  │  Cache       │  │  holder      │
│  Webhooks   │  │  Sessions    │  │              │
└─────────────┘  └──────────────┘  └──────────────┘
```

## Component Details

### 1. API Gateway Layer

**Responsibilities:**
- Request validation
- Rate limiting
- Security headers
- CORS handling
- Request logging

**Technologies:**
- express-rate-limit
- helmet
- cors
- express-validator

### 2. Application Layer

**Controllers:**
- Handle HTTP requests/responses
- Input validation
- Error handling
- Response formatting

**Routes:**
- URL mapping
- Middleware composition
- Request routing

### 3. Service Layer

**Product Service:**
- Business logic for products
- Database queries
- Cache management
- Search functionality

**OAuth2 Service:**
- Token management
- Token caching
- Concurrent request handling
- Token refresh logic

**Webhook Service:**
- Event processing
- Idempotency handling
- Retry logic
- Event deduplication

**SyncAPI Service:**
- External API calls
- Circuit breaker integration
- Retry with exponential backoff
- Response caching

### 4. Data Layer

**MySQL:**
- Primary data store
- ACID compliance
- Indexed queries
- Full-text search

**Redis:**
- Token caching
- Query result caching
- Session management
- Rate limit counters

## Data Flow

### Product Listing Request Flow

```
1. Client Request
   ↓
2. Rate Limiter (check limits)
   ↓
3. Request Logger (log request)
   ↓
4. Product Controller (validate params)
   ↓
5. Product Service
   ├─→ Check Redis Cache
   │   ├─→ Cache Hit → Return cached data
   │   └─→ Cache Miss → Continue
   ├─→ Query MySQL (with indexes)
   ├─→ Cache result in Redis
   └─→ Return data
   ↓
6. Response Logger (log response time)
   ↓
7. Client Response
```

### OAuth2 Token Flow

```
1. Service needs token
   ↓
2. OAuth2 Service
   ├─→ Check Redis Cache
   │   ├─→ Token exists → Return token
   │   └─→ Token missing → Continue
   ├─→ Check if refresh in progress
   │   ├─→ Yes → Wait for refresh
   │   └─→ No → Start refresh
   ├─→ Request token from OAuth2 provider
   ├─→ Cache token in Redis (with TTL)
   └─→ Return token
```

### Webhook Processing Flow

```
1. Webhook received
   ↓
2. Verify signature
   ↓
3. Check event_id (idempotency)
   ├─→ Event exists → Return cached result
   └─→ New event → Continue
   ↓
4. Store event in database
   ↓
5. Process event
   ├─→ Success → Mark completed
   └─→ Failure → Mark for retry
   ↓
6. Return response
```

## Database Schema

### Products Table

```sql
CREATE TABLE products (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    category VARCHAR(100) NOT NULL,
    price DECIMAL(10, 2) NOT NULL,
    stock_quantity INT UNSIGNED NOT NULL,
    farmer_id BIGINT UNSIGNED NOT NULL,
    farmer_name VARCHAR(255) NOT NULL,
    location VARCHAR(255),
    image_url VARCHAR(500),
    is_organic BOOLEAN DEFAULT FALSE,
    is_available BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    -- Performance indexes
    INDEX idx_category (category),
    INDEX idx_price (price),
    INDEX idx_category_price (category, price),
    INDEX idx_available_created (is_available, created_at),
    FULLTEXT INDEX idx_fulltext_search (name, description)
);
```

**Index Strategy:**
- Single-column indexes for simple filters
- Composite indexes for common query combinations
- Full-text index for search functionality
- Covering indexes to avoid table lookups

### Webhook Events Table

```sql
CREATE TABLE webhook_events (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    event_id VARCHAR(255) UNIQUE NOT NULL,
    event_type VARCHAR(100) NOT NULL,
    payload JSON,
    status ENUM('pending', 'processing', 'completed', 'failed'),
    retry_count INT UNSIGNED DEFAULT 0,
    processed_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    INDEX idx_event_id (event_id),
    INDEX idx_status (status)
);
```

## Caching Strategy

### Cache Layers

**Layer 1: Redis Cache**
- OAuth2 tokens
- Product lists
- Individual products
- Search results
- Aggregated counts

**Layer 2: Database Query Optimization**
- Indexed queries
- Query result reuse
- Connection pooling

### Cache Keys

```
oauth2:access_token              → OAuth2 token
product:{id}                     → Individual product
products:{query_hash}            → Product list
search:{query}:{limit}           → Search results
count:{filter_hash}              → Product counts
sync_api:{endpoint}              → External API responses
```

### TTL Strategy

| Cache Type | TTL | Rationale |
|------------|-----|-----------|
| OAuth2 Token | 3600s | Based on token expiry |
| Product List | 300s | Balance freshness vs performance |
| Individual Product | 300s | Moderate update frequency |
| Search Results | 300s | Search patterns change slowly |
| External API | 300s | Reduce external API calls |

## Performance Optimizations

### 1. Cursor-Based Pagination

**Traditional Offset Pagination:**
```sql
SELECT * FROM products LIMIT 20 OFFSET 10000;
-- Scans 10,020 rows to return 20
```

**Cursor-Based Pagination:**
```sql
SELECT * FROM products 
WHERE (created_at < ? OR (created_at = ? AND id < ?))
ORDER BY created_at DESC, id DESC
LIMIT 20;
-- Uses index, scans only 20 rows
```

**Benefits:**
- O(log n) complexity vs O(n)
- Consistent performance regardless of page depth
- No "page drift" issues

### 2. Index Optimization

**Composite Index Usage:**
```sql
-- Query
SELECT * FROM products 
WHERE category = 'Vegetables' AND price < 100
ORDER BY price ASC;

-- Uses index: idx_category_price (category, price)
-- Covering index eliminates table lookup
```

### 3. Connection Pooling

```typescript
const pool = mysql.createPool({
  connectionLimit: 10,
  queueLimit: 0,
  waitForConnections: true
});
```

**Benefits:**
- Reuse connections
- Reduce connection overhead
- Handle concurrent requests efficiently

### 4. Query Result Caching

```typescript
// Check cache first
const cached = await redis.get(cacheKey);
if (cached) return JSON.parse(cached);

// Query database
const result = await db.query(sql);

// Cache result
await redis.set(cacheKey, JSON.stringify(result), TTL);
```

## Reliability Patterns

### 1. Circuit Breaker

**States:**
- **CLOSED**: Normal operation, requests pass through
- **OPEN**: Too many failures, reject requests immediately
- **HALF_OPEN**: Testing if service recovered

**Configuration:**
```typescript
{
  threshold: 5,        // Open after 5 failures
  timeout: 60000,      // Stay open for 60s
  resetTimeout: 30000  // Try half-open after 30s
}
```

### 2. Retry with Exponential Backoff

```typescript
async function retryWithBackoff(fn, attempt = 1) {
  try {
    return await fn();
  } catch (error) {
    if (attempt >= MAX_RETRIES) throw error;
    
    const delay = INITIAL_DELAY * Math.pow(2, attempt - 1);
    await sleep(delay);
    return retryWithBackoff(fn, attempt + 1);
  }
}
```

**Delays:**
- Attempt 1: 1s
- Attempt 2: 2s
- Attempt 3: 4s

### 3. Rate Limiting

**Implementation:**
```typescript
const limiter = rateLimit({
  windowMs: 60000,     // 1 minute
  max: 100,            // 100 requests
  message: 'Too many requests'
});
```

**Benefits:**
- Prevent abuse
- Ensure fair usage
- Protect against DDoS

### 4. Idempotency

**Webhook Idempotency:**
```typescript
// Check if event already processed
const existing = await getEventById(event_id);
if (existing) {
  return { success: true, message: 'Already processed' };
}

// Process new event
await processEvent(event_id, payload);
```

## Scalability Considerations

### Horizontal Scaling

**Application Servers:**
- Stateless design
- Load balancer distribution
- Session storage in Redis

**Database:**
- Read replicas for read-heavy workloads
- Sharding for write scalability
- Connection pooling

**Cache:**
- Redis cluster for high availability
- Cache warming strategies
- Distributed caching

### Vertical Scaling

**Database:**
- Increase CPU/RAM for complex queries
- SSD storage for faster I/O
- Optimize indexes

**Application:**
- Increase worker processes
- Optimize memory usage
- Profile and optimize hot paths

## Monitoring & Observability

### Metrics to Track

**Application Metrics:**
- Request rate
- Response time (p50, p95, p99)
- Error rate
- Cache hit rate

**Database Metrics:**
- Query execution time
- Connection pool usage
- Slow query log
- Index usage

**Cache Metrics:**
- Hit/miss ratio
- Memory usage
- Eviction rate
- Key expiration

### Logging Strategy

**Log Levels:**
- ERROR: Application errors
- WARN: Warnings, retries
- INFO: Important events
- DEBUG: Detailed debugging

**Structured Logging:**
```typescript
logger.info('Request completed', {
  method: 'GET',
  path: '/api/products',
  status: 200,
  duration: '45ms'
});
```

## Security Considerations

### 1. Input Validation
- express-validator for request validation
- Type checking with TypeScript
- SQL injection prevention (parameterized queries)

### 2. Security Headers
- Helmet.js for security headers
- CORS configuration
- Rate limiting

### 3. Webhook Security
- HMAC signature verification
- Event deduplication
- Replay attack prevention

### 4. OAuth2 Security
- Secure token storage (Redis)
- Token expiration handling
- HTTPS for token exchange

## Deployment Architecture

### Production Setup

```
┌─────────────────┐
│  Load Balancer  │
└────────┬────────┘
         │
    ┌────┴────┐
    │         │
┌───▼──┐  ┌──▼───┐
│ App1 │  │ App2 │  (Multiple instances)
└───┬──┘  └──┬───┘
    │        │
    └────┬───┘
         │
    ┌────┴────┐
    │         │
┌───▼──┐  ┌──▼───┐
│MySQL │  │Redis │
│Master│  │Cluster│
└───┬──┘  └──────┘
    │
┌───▼──┐
│MySQL │
│Replica│
└──────┘
```

### Environment Configuration

**Development:**
- Local MySQL/Redis
- Debug logging
- Hot reload

**Staging:**
- Managed databases
- Production-like setup
- Performance testing

**Production:**
- High availability
- Auto-scaling
- Monitoring & alerts

## Trade-offs & Design Decisions

### 1. Cursor vs Offset Pagination
**Decision:** Cursor-based
**Rationale:** Better performance for large datasets
**Trade-off:** Cannot jump to arbitrary pages

### 2. MySQL vs PostgreSQL
**Decision:** MySQL
**Rationale:** Better full-text search, simpler setup
**Trade-off:** Less advanced features than PostgreSQL

### 3. Redis vs Memcached
**Decision:** Redis
**Rationale:** More features (TTL, data structures)
**Trade-off:** Slightly higher memory usage

### 4. Aggressive Caching
**Decision:** Short TTL (300s)
**Rationale:** Balance performance vs freshness
**Trade-off:** Potential stale data

## Future Enhancements

1. **GraphQL API** - More flexible querying
2. **Elasticsearch** - Advanced search capabilities
3. **Message Queue** - Async processing (RabbitMQ/Kafka)
4. **CDN Integration** - Static asset delivery
5. **Real-time Updates** - WebSocket support
6. **Advanced Analytics** - Data warehouse integration
7. **Multi-region Deployment** - Global availability
8. **API Versioning** - Backward compatibility

## Conclusion

This architecture is designed for:
- **Performance**: Sub-100ms response times for 1M+ products
- **Reliability**: Circuit breakers, retries, idempotency
- **Scalability**: Horizontal scaling, caching, optimized queries
- **Maintainability**: Clean code, TypeScript, comprehensive logging
