# Deployment Guide

## Quick Start - Local Development

### Prerequisites

- Python 3.9+
- Node.js 16+
- PostgreSQL 12+

### Setup Backend

1. **Navigate to backend directory**:

```bash
cd backend
```

2. **Create virtual environment**:

```bash
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

3. **Install dependencies**:

```bash
pip install -r requirements.txt
```

4. **Setup database**:

```bash
# Create local PostgreSQL database
createdb property_mgmt

# Update DATABASE_URL in .env
# DATABASE_URL=postgresql://postgres:password@localhost:5432/property_mgmt
```

5. **Run backend**:

```bash
python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Access API: http://localhost:8000
Swagger Docs: http://localhost:8000/docs

### Setup Frontend

1. **Navigate to frontend directory**:

```bash
cd frontend
```

2. **Install dependencies**:

```bash
npm install
```

3. **Run development server**:

```bash
npm run dev
```

Access app: http://localhost:3000

---

## Production Deployment

### Frontend Deployment (Vercel)

#### Option 1: Deploy with Vercel Dashboard

1. Go to https://vercel.com and sign in
2. Click "New Project"
3. Import your GitHub repository
4. Configure:
   - Framework: Other (for custom setup)
   - Build Command: `npm run build`
   - Output Directory: `dist`

5. Set Environment Variables in Vercel:

```
VITE_API_URL=https://your-api.herokuapp.com
```

6. Click "Deploy"

#### Option 2: Deploy with Vercel CLI

```bash
npm install -g vercel

cd frontend

vercel --prod
```

#### Environment Setup

Create `frontend/.env.production`:

```
VITE_API_URL=https://your-backend-domain.com
```

---

### Backend Deployment (Render)

#### Step 1: Prepare Backend

1. Ensure `requirements.txt` is up to date:

```bash
pip freeze > requirements.txt
```

2. Create `Procfile` in backend directory:

```
web: uvicorn app.main:app --host 0.0.0.0 --port $PORT
```

#### Step 2: Deploy to Render

1. Go to https://render.com and sign up
2. Click "New Web Service"
3. Connect your GitHub repository
4. Configure:
   - Name: `property-management-api`
   - Environment: `Python 3`
   - Build Command: `pip install -r requirements.txt`
   - Start Command: `uvicorn app.main:app --host 0.0.0.0 --port 10000`

5. Add Environment Variables under "Environment":

```
DATABASE_URL=postgresql://user:pass@host:5432/dbname
SECRET_KEY=your-production-secret-key
COMMISSION_RATE=0.15
CORS_ORIGINS=["https://your-frontend.vercel.app"]
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=1440
```

6. Click "Create Web Service"

#### Update Backend Environment

Update `backend/.env` for production or use environment variables on Render.

---

### Database Setup (Vercel Postgres / Supabase)

#### Option 1: Vercel Postgres

1. Go to https://vercel.com/storage
2. Click "Create" → "Postgres"
3. Change name to: `property_mgmt`
4. Click "Create"
5. Copy the connection string and set as `DATABASE_URL` in your backend environment

#### Option 2: Supabase

1. Go to https://supabase.com and sign up
2. Create new project
3. Go to Settings → Database
4. Copy connection string
5. Set `DATABASE_URL` in backend environment

#### Create Tables

Run migrations on your production database:

```bash
# On your local machine with production DATABASE_URL
python -c "
from app.core import engine
from app.models import Base
Base.metadata.create_all(bind=engine)
"
```

Or use Python directly:

```python
import os
from sqlalchemy import create_engine
from app.models import Base

DATABASE_URL = os.environ.get('DATABASE_URL')
engine = create_engine(DATABASE_URL)
Base.metadata.create_all(bind=engine)
```

---

## Complete Deployment Checklist

### Before Deployment

- [ ] Update `SECRET_KEY` in backend environment (use strong key)
- [ ] Set `CORS_ORIGINS` to your frontend domain
- [ ] Configure `DATABASE_URL` to production database
- [ ] Set `STRIPE_SECRET_KEY` if using Stripe
- [ ] Configure `AWS_*` variables if using S3
- [ ] Update frontend `VITE_API_URL` to backend domain
- [ ] Run tests locally
- [ ] Review all environment variables

### Frontend (Vercel)

**Environment Variables**:

```
VITE_API_URL=https://api.yourdomain.com
```

**Build Settings**:

- Framework: Other
- Build Command: `npm run build`
- Output Directory: `dist`
- Node Version: 18.x

**Deployment**:

```bash
git push origin main  # Auto-deploys
```

### Backend (Render/Railway/Fly.io)

**Environment Variables**:

```
DATABASE_URL=postgresql://...
SECRET_KEY=your-random-secret-key-here
COMMISSION_RATE=0.15
CORS_ORIGINS=["https://yourapp.vercel.app"]
STRIPE_SECRET_KEY=sk_live_...
```

**Example for Railway.app**:

```bash
# Install Railway CLI
brew install railway

# Login and link project
railway login
railway link

# Set environment
railway variables set DATABASE_URL "postgresql://..."

# Deploy
git push
```

**Example for Fly.io**:

```bash
# Install Fly CLI and login
brew install flyctl
flyctl auth login

# Create app
flyctl launch

# Set secrets
flyctl secrets set SECRET_KEY="your-secret-key"
flyctl secrets set DATABASE_URL="postgresql://..."

# Deploy
flyctl deploy
```

---

## Database Migrations

### Using Alembic (Recommended for production)

1. **Install Alembic**:

```bash
pip install alembic
```

2. **Initialize migrations**:

```bash
alembic init alembic
```

3. **Configure `alembic/env.py`**:

```python
from app.core import settings
from app.models import Base

config.set_main_option('sqlalchemy.url', settings.DATABASE_URL)
target_metadata = Base.metadata
```

4. **Create migration**:

```bash
alembic revision --autogenerate -m "Initial migration"
```

5. **Apply migration**:

```bash
alembic upgrade head
```

---

## Health Checks & Monitoring

### Health Endpoint

```bash
curl https://api.yourdomain.com/health
# Returns: {"status": "healthy"}
```

### Monitor on Render

- Go to your service page
- View logs in real-time
- Check metrics (CPU, memory, instances)

### Monitor on Vercel

- Go to your project dashboard
- Check deployment logs
- View edge function metrics

---

## Troubleshooting

### "Connection refused" error

- Check DATABASE_URL is correct
- Ensure database is running
- Verify firewall allows connection

### "CORS error" from frontend

- Add frontend URL to `CORS_ORIGINS` in backend
- Verify `CORS_ORIGINS` includes protocol (https://)

### "401 Unauthorized" on API calls

- Verify JWT token is being sent
- Check token expiration time
- Verify SECRET_KEY matches between frontend and backend

### Database connection pooling issues

- Increase pool_size in backend config
- Use connection pooling service (PgBouncer, Supabase)

### High latency

- Add database connection pooling
- Use CDN for frontend (Vercel default)
- Optimize API queries

---

## Performance Tips

1. **Database**: Add indexes on frequently queried columns
2. **Backend**: Use database connection pooling
3. **Frontend**: Enable code splitting with Vite
4. **Images**: Optimize and use CDN
5. **Caching**: Implement redis for session management (future)

---

## Scaling Considerations

1. **Horizontal Scaling**: Deploy multiple backend instances with load balancer
2. **Database**: Consider read replicas for reporting
3. **Caching**: Redis for session and notification caching
4. **Message Queue**: Use Celery/RQ for async tasks
5. **File Storage**: Use S3 for document uploads

---

## Disaster Recovery

1. **Database Backups**: Enable automated backups (Vercel Postgres, Supabase)
2. **Code Backup**: Use GitHub with branch protection
3. **Secrets Backup**: Store encrypted backup of environment variables
4. **Monitoring**: Set up alerts for errors and down time
5. **Documentation**: Keep runbooks for common issues

---

## Support & Resources

- **FastAPI Docs**: https://fastapi.tiangolo.com
- **Vercel Docs**: https://vercel.com/docs
- **Render Docs**: https://render.com/docs
- **Supabase Docs**: https://supabase.com/docs
- **SQLAlchemy Docs**: https://docs.sqlalchemy.org
