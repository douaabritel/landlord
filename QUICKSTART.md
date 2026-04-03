# Setup & Running Guide

## 📦 Local Development (5 minutes)

### Prerequisites Check

```bash
python --version        # Should be 3.9+
node --version         # Should be 16+
npm --version          # Should come with Node
psql --version         # PostgreSQL installed
```

### Step 1: Clone/Setup Backend

```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Create PostgreSQL database
createdb property_mgmt

# Database is ready to use (tables created on first run)
```

### Step 2: Start Backend

```bash
cd backend
python -m uvicorn app.main:app --reload --port 8000
```

✅ Backend running at: **http://localhost:8000**

Test health: `curl http://localhost:8000/health`

Access Swagger Docs: **http://localhost:8000/docs**

### Step 3: Start Frontend

```bash
cd frontend
npm install
npm run dev
```

✅ Frontend running at: **http://localhost:3000**

---

## 🌱 Optional: Load Demo Data

```bash
cd backend

# Seed database with sample landlords, tenants, properties, payments
python seed_demo_data.py
```

**Test Accounts**:

- Landlord: `landlord@example.com` / `password123`
- Tenant: `tenant@example.com` / `password123`

---

## 🎯 First-Time Demo Flow (10 minutes)

### Option A: Fresh Start (Sign Up)

1. **Frontend**: http://localhost:3000
2. **Sign Up as Landlord**
   - Email: `your-email@example.com`
   - Name: Your Name
   - Phone: +212612345678
   - Password: Anything
   - Role: Landlord
3. **Create Property**
   - Title: My First Apartment
   - Address: 123 Main Street
   - City: Marrakech
   - Bedrooms: 2
   - Bathrooms: 1
   - Monthly Rent: 5000
4. **View Dashboard**
   - See: 1 property, 0 tenants, etc.

### Option B: Quick Demo (With Demo Data)

1. **Seed demo data** (see above)
2. **Login as landlord**: `landlord@example.com` / `password123`
3. **View dashboard** with 2 properties, 2 tenants, 2 payments, etc.
4. **Login as tenant**: `tenant@example.com` / `password123`
5. **View tenant dashboard** with declarations and upcoming payments

---

## 🚀 Production Deployment (30 minutes)

### Pre-Deployment Checklist

- [ ] Update `SECRET_KEY` in backend (use strong random key)
- [ ] Update `DATABASE_URL` to production database
- [ ] Set `CORS_ORIGINS` to frontend domain
- [ ] Test payment flow locally
- [ ] Run `npm run build` for frontend (check for errors)
- [ ] Review all environment variables

### Deploy Frontend to Vercel

```bash
cd frontend

# Install Vercel CLI (one-time)
npm install -g vercel

# Deploy (you'll be prompted to login)
vercel --prod
```

Or connect GitHub repository in Vercel dashboard: https://vercel.com/new

**Set environment variable in Vercel**:

- Key: `VITE_API_URL`
- Value: `https://your-backend-domain.com`

### Deploy Backend to Render

1. Push code to GitHub
2. Go to https://render.com/new
3. Select "Web Service"
4. Connect GitHub repository
5. **Configure**:
   - Name: `property-management-api`
   - Environment: `Python 3`
   - Build Command: `pip install -r requirements.txt`
   - Start Command: `uvicorn app.main:app --host 0.0.0.0 --port 10000`

6. **Add Environment Variables**:
   - `DATABASE_URL`: Your PostgreSQL connection string
   - `SECRET_KEY`: Random secure key
   - `COMMISSION_RATE`: 0.15
   - `CORS_ORIGINS`: `["https://your-frontend.vercel.app"]`

7. Click "Create Web Service"

### Setup Database

**Option 1: Vercel Postgres**

- https://vercel.com/storage
- Create Postgres database
- Copy connection string to `DATABASE_URL`

**Option 2: Supabase**

- https://supabase.com
- Create project
- Copy connection string to `DATABASE_URL`

**Option 3: Self-hosted PostgreSQL**

- Use any managed PostgreSQL service
- Update `DATABASE_URL`

**Tables auto-create** on first backend startup.

---

## 🔍 Testing the MVP

### Test 1: Landlord Creates Property

```bash
# 1. Login as landlord
# 2. Create new property
# 3. Verify dashboard shows "total_properties: 1"
```

### Test 2: Tenant Declares and Pays

```bash
# 1. Login as tenant
# 2. Go to property detail
# 3. Submit "Monthly Declaration"
# 4. Click "Pay Rent"
# 5. Verify:
#    - Payment processed
#    - Commission calculated (15%)
#    - Payment history shows split amounts
```

### Test 3: API Endpoint Test

```bash
# Get token
curl -X POST "http://localhost:8000/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"email":"landlord@example.com","password":"password123"}'

# Copy the access_token from response

# Get landlord dashboard
curl -X GET "http://localhost:8000/dashboard/landlord" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

---

## 📊 API Status Check

```bash
# Health check (no auth required)
curl http://localhost:8000/health

# Should return: {"status": "healthy"}
```

---

## 🐛 Troubleshooting

### Backend won't start: "Database connection refused"

```bash
# Check PostgreSQL is running
psql -l

# Check DATABASE_URL in .env is correct
# Format: postgresql://user:password@localhost:5432/property_mgmt
```

### Frontend shows "API Error"

```bash
# Check backend is running on port 8000
curl http://localhost:8000/health

# Check VITE_API_URL in frontend/.env
# Should be: http://localhost:8000
```

### Port already in use

```bash
# Change port in backend:
python -m uvicorn app.main:app --port 8001

# Change port in frontend (vite.config.js):
# server: { port: 3001 }
```

### "Module not found" errors

Backend:

```bash
pip install -r requirements.txt
```

Frontend:

```bash
npm install
rm -rf node_modules package-lock.json
npm install
```

### Database table errors

```bash
# Drop and recreate database
dropdb property_mgmt
createdb property_mgmt

# Tables auto-create on next backend run
```

---

## 🚦 Development Workflow

### Making Changes

**Backend**:

```bash
# Edit app/models/__init__.py or other files
# Changes auto-reload with --reload flag
# Check http://localhost:8000/docs for updated schema
```

**Frontend**:

```bash
# Edit src/pages, src/components, etc.
# Hot reload automatically
# Check http://localhost:3000 in browser
```

### Adding New Endpoint

1. Create route in `backend/app/routers/`
2. Use `@router.get()`, `@router.post()`, etc.
3. Add JWT dependency: `Depends(get_current_user)`
4. Swagger docs auto-generate

### Adding New Database Table

1. Create model in `backend/app/models/__init__.py`
2. Create schema in `backend/app/schemas/__init__.py`
3. Create router in `backend/app/routers/`
4. Restart backend (tables auto-create)

---

## 📚 Documentation

- **README.md** - Project overview & demo walkthrough
- **docs/ARCHITECTURE.md** - System design & database schema
- **docs/DEPLOYMENT.md** - Complete production deployment guide
- **docs/API.md** - Full API endpoint documentation
- **Backend Swagger**: http://localhost:8000/docs (auto-generated)

---

## 🎓 Demo Commands

```bash
# Get Landlord Dashboard
curl -X GET "http://localhost:8000/dashboard/landlord" \
  -H "Authorization: Bearer {token}"

# Create Property
curl -X POST "http://localhost:8000/properties/" \
  -H "Authorization: Bearer {token}" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Test Property",
    "address": "123 Main St",
    "city": "Marrakech",
    "bedrooms": 2,
    "bathrooms": 1,
    "monthly_rent": 5000
  }'

# Submit Monthly Declaration
curl -X POST "http://localhost:8000/declarations/monthly" \
  -H "Authorization: Bearer {token}" \
  -H "Content-Type: application/json" \
  -d '{
    "property_id": 1,
    "lease_id": 1,
    "month": "2026-04",
    "is_clean": true,
    "is_undamaged": true,
    "no_damage": true,
    "acknowledgement": true
  }'

# Process Payment
curl -X POST "http://localhost:8000/payments/" \
  -H "Authorization: Bearer {token}" \
  -H "Content-Type: application/json" \
  -d '{
    "lease_id": 1,
    "amount": 5000,
    "month": "2026-04"
  }'
```

---

## ⏱️ Expected Startup Times

- Backend startup: **2-3 seconds** (with --reload)
- Frontend startup: **1-2 seconds**
- Database creation: **Automatic on startup**
- Seed demo data: **1-2 seconds**

---

## ✅ Verification Checklist

After setup:

- [ ] Backend running: `http://localhost:8000/health` ✓
- [ ] Frontend running: `http://localhost:3000` ✓
- [ ] Can sign up new user ✓
- [ ] Can login ✓
- [ ] Can create property ✓
- [ ] Can submit declaration ✓
- [ ] Can process payment ✓
- [ ] Can view dashboard ✓
- [ ] Swagger docs visible: `http://localhost:8000/docs` ✓

---

## 🚀 Next Steps

1. Review [ARCHITECTURE.md](docs/ARCHITECTURE.md) for system design
2. Review [API.md](docs/API.md) for endpoint details
3. Check out [DEPLOYMENT.md](docs/DEPLOYMENT.md) for production
4. Start building features or deploying!

---

Good luck! 🚀
