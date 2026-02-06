# FarmLokal Backend API

A high-performance, scalable backend system for FarmLokal - a hyperlocal marketplace connecting households with local farmers.

## 🚀 Features

### Core Functionality
- **OAuth2 Client Credentials Flow** - Secure authentication with Redis-based token caching
- **High-Performance Product API** - Optimized for 1M+ records with cursor-based pagination
- **External API Integrations**
  - Synchronous API with timeout handling and retries
  - Webhook/callback API with idempotency and safe retry handling
- **Advanced Reliability Patterns**
  - Circuit Breaker pattern for external API calls
  - Rate limiting (general, strict, and webhook-specific)
  - Multi-level caching (Redis + query optimization)
  - Exponential backoff retry logic

### Technical Highlights
- **TypeScript** for type safety and better developer experience
- **MySQL** with optimized indexes for large datasets
- **Redis** for caching and session management
- **Docker** support for easy deployment
- **Comprehensive logging** with Winston
- **Graceful shutdown** handling

## 📋 Prerequisites

- Node.js 18+ 
- MySQL 8.0+
- Redis 7+
- Docker (optional)

## 🛠️ Installation

### 1. Clone the repository
```bash
git clone <your-repo-url>
cd farmlokal-backend
```

### 2. Install dependencies
```bash
npm install
```

### 3. Configure environment variables
```bash
cp .env.example .env
```

Edit `.env` with your configuration:
```env
# Database
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=farmlokal

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# OAuth2 (use GitHub OAuth App or any OAuth2 provider)
OAUTH_CLIENT_ID=your_client_id
OAUTH_CLIENT_SECRET=your_client_secret
OAUTH_TOKEN_URL=https://github.com/login/oauth/access_token
```

### 4. Setup database
```bash
# Using Docker
docker-compose up -d mysql redis

# Or manually create database
mysql -u root -p < src/database/schema.sql
```

### 5. Seed database (optional)
```bash
# Seed with 10,000 products (default)
npm run seed

# Seed with custom count (e.g., 100,000)
npm run seed 100000
```

## 🚀 Running the Application

### Development Mode
```bash
npm run dev
```

### Production Mode
```bash
npm run build
npm start
```

### Using Docker
```bash
docker-compose up -d
```

The API will be available at `http://localhost:3000`

## 📚 API Documentation

### Base URL
```
http://localhost:3000/api
```

### Endpoints

#### 1. Health Check
```http
GET /api/health
```

#### 2. Products API

**List Products** (with pagination, sorting, filters)
```http
GET /api/products?cursor=<cursor>&limit=20&sortBy=price&sortOrder=ASC&category=Vegetables&minPrice=10&maxPrice=500&location=Bangalore&isOrganic=true&isAvailable=true&search=tomato
```

Query Parameters:
- `cursor` (string, optional) - Cursor for pagination
- `limit` (number, optional) - Results per page (max 100, default 20)
- `sortBy` (string, optional) - Sort field: `price`, `created_at`, `name`
- `sortOrder` (string, optional) - Sort order: `ASC`, `DESC`
- `category` (string, optional) - Filter by category
- `minPrice` (number, optional) - Minimum price filter
- `maxPrice` (number, optional) - Maximum price filter
- `location` (string, optional) - Filter by location
- `isOrganic` (boolean, optional) - Filter organic products
- `isAvailable` (boolean, optional) - Filter available products
- `search` (string, optional) - Search in name and description

Response:
```json
{
  "success": true,
  "data": [...],
  "pagination": {
    "nextCursor": "eyJpZCI6MTAwLCJ2YWx1ZSI6MTIzLjQ1fQ==",
    "hasMore": true,
    "limit": 20
  },
  "meta": {
    "responseTime": "45ms"
  }
}
```

**Get Product by ID**
```http
GET /api/products/:id
```

**Search Products** (Full-text search)
```http
GET /api/products/search?q=tomato&limit=20
```

**Product Statistics**
```http
GET /api/products/stats?category=Vegetables&location=Bangalore
```

#### 3. Webhook API

**Receive Webhook**
```http
POST /api/webhooks
Content-Type: application/json
X-Webhook-Signature: <signature>

{
  "event_id": "unique-event-id",
  "event_type": "product.created",
  "payload": {
    "product_id": 123,
    "name": "Fresh Tomatoes"
  }
}
```

**Retry Failed Webhooks**
```http
POST /api/webhooks/retry
```

#### 4. External API Integration

**Fetch User Data** (Demonstrates sync API with circuit breaker)
```http
GET /api/external/users/:id
```

**Fetch Posts**
```http
GET /api/external/posts?limit=10
```

**Circuit Breaker Stats**
```http
GET /api/external/circuit-breaker
```

**OAuth2 Token Status**
```http
GET /api/external/oauth/token
```

## 🏗️ Architecture

### System Design

```
┌─────────────┐
│   Client    │
└──────┬──────┘
       │
       ▼
┌─────────────────────────────────────┐
│     Express.js Application          │
│  ┌──────────────────────────────┐   │
│  │  Rate Limiter Middleware     │   │
│  └──────────────────────────────┘   │
│  ┌──────────────────────────────┐   │
│  │  Request Logger              │   │
│  └──────────────────────────────┘   │
│  ┌──────────────────────────────┐   │
│  │  Routes & Controllers        │   │
│  └──────────────────────────────┘   │
└─────────────┬───────────────────────┘
              │
    ┌─────────┴─────────┐
    ▼                   ▼
┌─────────┐      ┌──────────────┐
│  Redis  │      │    MySQL     │
│ (Cache) │      │  (Database)  │
└─────────┘      └──────────────┘
```

### Caching Strategy

**Multi-Level Caching:**
1. **Redis Cache** - Primary cache layer
   - OAuth2 tokens (TTL: 3600s)
   - Product lists (TTL: 300s)
   - Individual products (TTL: 300s)
   - Search results (TTL: 300s)
   - Product counts (TTL: 300s)

2. **Database Query Optimization**
   - Composite indexes for common query patterns
   - Covering indexes to avoid table lookups
   - Full-text search indexes

**Cache Invalidation:**
- Time-based expiration (TTL)
- Manual invalidation on data updates
- Cache warming on application startup

### Performance Optimizations

#### 1. Database Optimizations
- **Cursor-based pagination** - Efficient for large datasets (no OFFSET)
- **Composite indexes** - Optimized for common query patterns:
  ```sql
  INDEX idx_category_price (category, price)
  INDEX idx_category_available (category, is_available)
  INDEX idx_available_created (is_available, created_at)
  ```
- **Full-text search** - Fast text search without LIKE queries
- **Connection pooling** - Reuse database connections

#### 2. Caching Strategy
- **Redis caching** - Reduce database load
- **Query result caching** - Cache expensive queries
- **Token caching** - Avoid repeated OAuth2 token requests

#### 3. API Optimizations
- **Rate limiting** - Prevent abuse and ensure fair usage
- **Response compression** - Reduce bandwidth (via Helmet)
- **Efficient JSON serialization** - Fast response generation

### Reliability Patterns

#### 1. Circuit Breaker
Prevents cascading failures when external services are down:
- **CLOSED** - Normal operation
- **OPEN** - Failing fast, rejecting requests
- **HALF_OPEN** - Testing if service recovered

Configuration:
- Threshold: 5 failures
- Timeout: 60 seconds
- Reset timeout: 30 seconds

#### 2. Retry Logic
Exponential backoff for transient failures:
- Initial delay: 1 second
- Max retries: 3
- Backoff multiplier: 2x

#### 3. Rate Limiting
Multiple rate limit tiers:
- **General API**: 100 requests/minute
- **Strict endpoints**: 10 requests/15 minutes
- **Webhooks**: 50 requests/minute

#### 4. Idempotency
Webhook events use `event_id` for deduplication:
- Prevents duplicate processing
- Safe retry handling
- Event status tracking

### OAuth2 Implementation

**Client Credentials Flow:**
1. Request token from OAuth2 provider
2. Cache token in Redis with TTL (90% of expires_in)
3. Reuse cached token for subsequent requests
4. Handle concurrent requests (single token refresh)
5. Automatic token refresh before expiry

**Concurrency Safety:**
- Only one token refresh at a time
- Concurrent requests wait for ongoing refresh
- Prevents token refresh race conditions

## 🧪 Testing

### Manual Testing

1. **Start services**
```bash
docker-compose up -d
```

2. **Seed database**
```bash
npm run seed 10000
```

3. **Test endpoints**
```bash
# Health check
curl http://localhost:3000/api/health

# List products
curl "http://localhost:3000/api/products?limit=10&sortBy=price&sortOrder=ASC"

# Search products
curl "http://localhost:3000/api/products/search?q=tomato"

# Get product by ID
curl http://localhost:3000/api/products/1

# Test external API
curl http://localhost:3000/api/external/users/1

# Test circuit breaker
curl http://localhost:3000/api/external/circuit-breaker
```

### Performance Testing

Use Apache Bench or similar tools:
```bash
# Test product listing endpoint
ab -n 1000 -c 10 http://localhost:3000/api/products

# Test with pagination
ab -n 1000 -c 10 "http://localhost:3000/api/products?limit=20"
```

## 📊 Performance Metrics

### Expected Performance (with 1M+ products)

| Endpoint | Response Time | Throughput |
|----------|---------------|------------|
| GET /products (cached) | < 10ms | 1000+ req/s |
| GET /products (uncached) | < 100ms | 200+ req/s |
| GET /products/:id (cached) | < 5ms | 2000+ req/s |
| Full-text search | < 50ms | 500+ req/s |

### Database Query Performance
- Cursor pagination: O(log n) - constant time regardless of dataset size
- Indexed queries: < 50ms for 1M+ records
- Full-text search: < 100ms for 1M+ records

## 🔒 Security

- **Helmet.js** - Security headers
- **CORS** - Cross-origin resource sharing
- **Rate Limiting** - DDoS protection
- **Input Validation** - express-validator
- **Webhook Signature Verification** - HMAC-SHA256

## 📝 Trade-offs & Design Decisions

### 1. Cursor-based vs Offset-based Pagination
**Choice:** Cursor-based pagination

**Rationale:**
- Better performance for large datasets (O(log n) vs O(n))
- Consistent results even with data changes
- No "page drift" issues

**Trade-off:**
- Cannot jump to arbitrary pages
- Slightly more complex implementation

### 2. Redis Caching
**Choice:** Aggressive caching with TTL

**Rationale:**
- Dramatically reduces database load
- Improves response times
- Handles traffic spikes

**Trade-off:**
- Potential stale data (mitigated with short TTL)
- Additional infrastructure complexity

### 3. Circuit Breaker Pattern
**Choice:** Fail-fast approach

**Rationale:**
- Prevents cascading failures
- Improves system resilience
- Better user experience during outages

**Trade-off:**
- Some requests fail during recovery
- Requires careful threshold tuning

### 4. Full-text Search vs Elasticsearch
**Choice:** MySQL full-text search

**Rationale:**
- Simpler infrastructure
- Good enough for moderate search needs
- Lower operational overhead

**Trade-off:**
- Less powerful than Elasticsearch
- Limited search features

## 🚀 Deployment

### Render Deployment

1. **Create Render account** at https://render.com

2. **Create services:**
   - **Web Service** (Node.js)
   - **MySQL Database**
   - **Redis Instance**

3. **Configure environment variables** in Render dashboard

4. **Deploy:**
```bash
git push origin main
```

Render will automatically build and deploy.

### Environment Variables for Production
```env
NODE_ENV=production
PORT=3000
DB_HOST=<render-mysql-host>
DB_USER=<render-mysql-user>
DB_PASSWORD=<render-mysql-password>
DB_NAME=farmlokal
REDIS_HOST=<render-redis-host>
REDIS_PASSWORD=<render-redis-password>
```

## 📦 Project Structure

```
farmlokal-backend/
├── src/
│   ├── config/           # Configuration files
│   ├── controllers/      # Request handlers
│   ├── database/         # Database connections
│   ├── middleware/       # Express middleware
│   ├── routes/           # API routes
│   ├── services/         # Business logic
│   ├── scripts/          # Utility scripts
│   ├── utils/            # Helper functions
│   ├── app.ts            # Express app setup
│   └── server.ts         # Server entry point
├── logs/                 # Application logs
├── .env.example          # Environment template
├── docker-compose.yml    # Docker configuration
├── Dockerfile            # Container definition
├── package.json          # Dependencies
├── tsconfig.json         # TypeScript config
└── README.md             # This file
```

## 🤝 Contributing

This is an individual assignment. Contributions are not accepted.

## 📄 License

MIT

## 👨‍💻 Author

Built for FarmLokal Backend Assignment

## 🔗 Links

- **GitHub Repository:** <your-repo-url>
- **Deployed API:** <render-url>
- **Documentation:** This README

---

## 🎯 Assignment Checklist

- [x] OAuth2 Client Credentials flow with Redis caching
- [x] Token refresh and concurrency handling
- [x] Synchronous external API integration
- [x] Timeout handling and retries with exponential backoff
- [x] Webhook/callback API integration
- [x] Idempotency and safe retry handling
- [x] Product listing API with cursor-based pagination
- [x] Sorting, search, and filters
- [x] Optimized for 1M+ records
- [x] Proper indexes and caching
- [x] Circuit breaker pattern
- [x] Rate limiting
- [x] Multi-level caching
- [x] Docker support
- [x] Comprehensive documentation
- [x] Performance optimizations
- [x] Error handling and logging

## 📈 Next Steps

1. Set up OAuth2 credentials (GitHub OAuth App recommended)
2. Deploy to Render
3. Seed production database
4. Monitor performance metrics
5. Optimize based on real-world usage
