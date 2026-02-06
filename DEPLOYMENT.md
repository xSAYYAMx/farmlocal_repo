# Deployment Guide - Render

This guide walks you through deploying the FarmLokal Backend to Render.

## Prerequisites

- GitHub account
- Render account (free tier available at https://render.com)
- Code pushed to GitHub repository

## Step 1: Prepare Your Repository

### 1.1 Push Code to GitHub
```bash
git init
git add .
git commit -m "Initial commit - FarmLokal Backend"
git branch -M main
git remote add origin <your-github-repo-url>
git push -u origin main
```

### 1.2 Verify Files
Ensure these files are in your repository:
- `package.json`
- `tsconfig.json`
- `Dockerfile`
- `src/` directory with all source files
- `.env.example` (NOT `.env`)

## Step 2: Create Render Account

1. Go to https://render.com
2. Sign up with GitHub
3. Authorize Render to access your repositories

## Step 3: Create MySQL Database

### 3.1 Create Database Service
1. Click **New +** → **PostgreSQL** or use external MySQL provider
2. For MySQL, use external provider like:
   - **PlanetScale** (recommended, free tier)
   - **Railway** (has MySQL)
   - **AWS RDS** (paid)

### Using PlanetScale (Recommended)

1. Go to https://planetscale.com
2. Create account and new database
3. Name it `farmlokal`
4. Get connection details:
   - Host
   - Username
   - Password
   - Database name

### Alternative: Railway MySQL

1. Go to https://railway.app
2. Create new project
3. Add MySQL database
4. Copy connection details

## Step 4: Create Redis Instance

### 4.1 Using Render Redis (Recommended)
1. In Render dashboard, click **New +**
2. Select **Redis**
3. Configure:
   - Name: `farmlokal-redis`
   - Plan: Free
4. Click **Create Redis**
5. Copy the **Internal Redis URL**

### Alternative: Upstash Redis
1. Go to https://upstash.com
2. Create Redis database
3. Copy connection URL

## Step 5: Create Web Service

### 5.1 Create Service
1. In Render dashboard, click **New +**
2. Select **Web Service**
3. Connect your GitHub repository
4. Configure:
   - **Name**: `farmlokal-backend`
   - **Region**: Choose closest to you
   - **Branch**: `main`
   - **Root Directory**: Leave empty
   - **Runtime**: `Node`
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `npm start`
   - **Plan**: Free

### 5.2 Configure Environment Variables

Click **Advanced** → **Add Environment Variable**

Add these variables:

```env
NODE_ENV=production
PORT=3000

# Database (from PlanetScale or Railway)
DB_HOST=<your-mysql-host>
DB_PORT=3306
DB_USER=<your-mysql-user>
DB_PASSWORD=<your-mysql-password>
DB_NAME=farmlokal

# Redis (from Render or Upstash)
REDIS_HOST=<your-redis-host>
REDIS_PORT=6379
REDIS_PASSWORD=<your-redis-password>

# OAuth2 (GitHub OAuth App)
OAUTH_CLIENT_ID=<your-github-client-id>
OAUTH_CLIENT_SECRET=<your-github-client-secret>
OAUTH_TOKEN_URL=https://github.com/login/oauth/access_token
OAUTH_SCOPE=read:user

# External API
SYNC_API_URL=https://jsonplaceholder.typicode.com
SYNC_API_TIMEOUT=5000

# Webhook
WEBHOOK_SECRET=<generate-random-secret>

# Cache
CACHE_TTL=300
TOKEN_CACHE_TTL=3600

# Rate Limiting
RATE_LIMIT_WINDOW_MS=60000
RATE_LIMIT_MAX_REQUESTS=100

# Circuit Breaker
CIRCUIT_BREAKER_THRESHOLD=5
CIRCUIT_BREAKER_TIMEOUT=60000
CIRCUIT_BREAKER_RESET_TIMEOUT=30000
```

### 5.3 Deploy
1. Click **Create Web Service**
2. Wait for deployment (5-10 minutes)
3. Your API will be available at: `https://farmlokal-backend.onrender.com`

## Step 6: Setup GitHub OAuth App

### 6.1 Create OAuth App
1. Go to https://github.com/settings/developers
2. Click **New OAuth App**
3. Configure:
   - **Application name**: FarmLokal Backend
   - **Homepage URL**: `https://farmlokal-backend.onrender.com`
   - **Authorization callback URL**: `https://farmlokal-backend.onrender.com/api/oauth/callback`
4. Click **Register application**
5. Copy **Client ID** and **Client Secret**

### 6.2 Update Environment Variables
1. Go to Render dashboard → Your service
2. Click **Environment**
3. Update:
   - `OAUTH_CLIENT_ID`: <your-client-id>
   - `OAUTH_CLIENT_SECRET`: <your-client-secret>
4. Click **Save Changes**
5. Service will auto-redeploy

## Step 7: Initialize Database

### 7.1 Connect to Database
Using PlanetScale CLI or MySQL client:

```bash
# Install PlanetScale CLI
brew install planetscale/tap/pscale  # Mac
scoop install pscale                  # Windows

# Connect to database
pscale shell farmlokal main

# Or use MySQL client
mysql -h <host> -u <user> -p<password> <database>
```

### 7.2 Run Schema
```sql
-- Copy contents of src/database/schema.sql and paste
```

### 7.3 Seed Database (Optional)

**Option 1: Using Render Shell**
1. In Render dashboard, go to your service
2. Click **Shell** tab
3. Run:
```bash
npm run seed 10000
```

**Option 2: Using Local Script**
1. Update `.env` with production database credentials
2. Run locally:
```bash
npm run seed 100000
```

## Step 8: Verify Deployment

### 8.1 Test Endpoints
```bash
# Health check
curl https://farmlokal-backend.onrender.com/api/health

# Get products
curl https://farmlokal-backend.onrender.com/api/products

# Search
curl "https://farmlokal-backend.onrender.com/api/products/search?q=tomato"
```

### 8.2 Check Logs
1. In Render dashboard, go to your service
2. Click **Logs** tab
3. Verify no errors

## Step 9: Custom Domain (Optional)

### 9.1 Add Custom Domain
1. In Render dashboard, go to your service
2. Click **Settings** → **Custom Domain**
3. Add your domain (e.g., `api.farmlokal.com`)
4. Follow DNS configuration instructions

### 9.2 Update OAuth App
Update GitHub OAuth App callback URL to use custom domain

## Performance Optimization for Production

### 1. Enable Compression
Already enabled via Helmet middleware

### 2. Database Optimization
```sql
-- Ensure indexes are created
SHOW INDEX FROM products;

-- Analyze query performance
EXPLAIN SELECT * FROM products WHERE category = 'Vegetables' LIMIT 20;
```

### 3. Redis Configuration
- Use Redis persistence (RDB or AOF)
- Monitor memory usage
- Set appropriate eviction policy

### 4. Monitoring

**Render Built-in Monitoring:**
- CPU usage
- Memory usage
- Response times

**External Monitoring (Recommended):**
- **New Relic**: Application performance monitoring
- **Sentry**: Error tracking
- **LogDNA**: Log management

## Scaling

### Horizontal Scaling
1. In Render dashboard, go to your service
2. Click **Settings** → **Scaling**
3. Increase number of instances

### Vertical Scaling
1. Upgrade to paid plan
2. Select larger instance type

### Database Scaling
- **PlanetScale**: Automatic scaling
- **Railway**: Upgrade plan
- **AWS RDS**: Increase instance size

## Troubleshooting

### Build Fails
```bash
# Check build logs in Render dashboard
# Common issues:
# - Missing dependencies in package.json
# - TypeScript compilation errors
# - Node version mismatch
```

### Database Connection Error
```bash
# Verify environment variables
# Check database host/port/credentials
# Ensure database is accessible from Render
# Check firewall rules
```

### Redis Connection Error
```bash
# Verify Redis URL
# Check Redis instance status
# Ensure Redis is accessible from Render
```

### High Response Times
```bash
# Check database query performance
# Verify Redis caching is working
# Monitor Render metrics
# Consider upgrading instance
```

## Cost Estimation

### Free Tier (Render)
- **Web Service**: Free (spins down after inactivity)
- **Redis**: Free (25 MB)
- **Total**: $0/month

### Paid Tier (Recommended for Production)
- **Web Service**: $7/month (always on)
- **Redis**: $10/month (1 GB)
- **Database** (PlanetScale): $29/month (10 GB)
- **Total**: ~$46/month

## Backup Strategy

### Database Backups
- **PlanetScale**: Automatic daily backups
- **Railway**: Manual backups
- **AWS RDS**: Automated backups

### Redis Backups
- Enable RDB persistence
- Schedule periodic snapshots

## Security Checklist

- [ ] Environment variables secured
- [ ] Database credentials rotated
- [ ] HTTPS enabled (automatic on Render)
- [ ] Rate limiting configured
- [ ] CORS properly configured
- [ ] Webhook signature verification enabled
- [ ] OAuth2 credentials secured

## Monitoring Checklist

- [ ] Health check endpoint working
- [ ] Logs being collected
- [ ] Error tracking configured
- [ ] Performance metrics monitored
- [ ] Database performance tracked
- [ ] Redis cache hit rate monitored

## Post-Deployment

### 1. Update README
Add deployed URL to README.md:
```markdown
## Live Demo
API: https://farmlokal-backend.onrender.com
```

### 2. Test All Features
- Product listing
- Search
- Pagination
- Webhooks
- External API integration
- Circuit breaker
- Rate limiting

### 3. Performance Testing
```bash
# Use Apache Bench or similar
ab -n 1000 -c 10 https://farmlokal-backend.onrender.com/api/products
```

### 4. Documentation
Update documentation with:
- Deployed URL
- API examples using production URL
- Performance metrics

## Support

For deployment issues:
1. Check Render logs
2. Verify environment variables
3. Test database/Redis connectivity
4. Review Render documentation: https://render.com/docs

## Useful Links

- **Render Dashboard**: https://dashboard.render.com
- **PlanetScale Dashboard**: https://app.planetscale.com
- **GitHub OAuth Apps**: https://github.com/settings/developers
- **Render Documentation**: https://render.com/docs
