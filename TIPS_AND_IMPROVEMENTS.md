# Tips & Future Improvements

## 🎯 Pro Tips for MVP Usage

### Local Testing

```bash
# Terminal 1: Backend
cd backend && python -m uvicorn app.main:app --reload

# Terminal 2: Frontend
cd frontend && npm run dev

# Terminal 3: Optional - Seed demo data
cd backend && python seed_demo_data.py
```

### Quick API Testing

Use Swagger at `http://localhost:8000/docs` - no curl needed!

### Common Fixes

- Port in use? Change in vite.config.js or uvicorn command
- Database errors? Run `dropdb property_mgmt && createdb property_mgmt`
- Module errors? Clear `node_modules` and `pip cache`

### Performance Tips

- Frontend: Vite builds in <1 second
- Backend: FastAPI reloads in <2 seconds
- Requests: Use browser DevTools Network tab

---

## 🚀 Deployment Pro Tips

### Vercel Frontend

- Auto-deploys on git push
- No configuration needed beyond env vars
- Scales automatically
- $0 cost for hobby projects

### Render Backend

- Free tier available ($7/month for paid)
- Auto-deploys on git push
- Generous free tier limit (750 hours/month)
- Good for production MVP

### Database Sizing

- Start with Vercel Postgres free tier
- Or Supabase free tier (good enough for MVP)
- Can always scale later

### Cost Estimate (Monthly)

- Frontend (Vercel): $0
- Backend (Render): $0-7
- Database (Vercel): $0-5
- **Total**: $0-12/month for MVP

---

## 🔧 Architecture Tips

### Adding New Feature (Property Documents)

1. **Add Database Model** (app/models/**init**.py):

```python
class Document(Base):
    __tablename__ = "documents"
    id = Column(Integer, primary_key=True)
    property_id = Column(Integer, ForeignKey("properties.id"))
    file_url = Column(String(500))
    document_type = Column(String(50))
```

2. **Add Schema** (app/schemas/**init**.py):

```python
class DocumentCreate(BaseModel):
    property_id: int
    file_url: str
    document_type: str
```

3. **Add Router** (app/routers/documents.py):

```python
@router.post("/documents/", response_model=DocumentResponse)
def upload_document(...):
    pass
```

4. **Update main.py**:

```python
from app.routers import documents
app.include_router(documents.router)
```

5. **Restart backend** - Done! Tables auto-create

### Modifying Commission Rate

```python
# Change in .env or environment variable
COMMISSION_RATE=0.20  # 20% instead of 15%

# All payments automatically use new rate
```

### Adding New Roles (e.g., Admin)

```python
# models/__init__.py
class UserRole(str, enum.Enum):
    LANDLORD = "landlord"
    TENANT = "tenant"
    ADMIN = "admin"  # NEW

# security.py
async def get_current_admin(current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return current_user
```

---

## 📈 Future Enhancements (Roadmap)

### Phase 1: Payment Integration (2-4 hours)

```python
# stripe requirement
from stripe import Charge

@router.post("/payments/stripe")
def process_stripe_payment(payment_data: StripePaymentCreate, ...):
    charge = Charge.create(
        amount=int(payment_data.amount * 100),
        currency="usd",
        source=payment_data.stripe_token,
    )
    # Record payment in database
    return payment
```

### Phase 2: Email Notifications (1-2 hours)

```python
from fastapi_mail import FastMail, MessageSchema

async def send_rent_reminder(user_email, amount):
    message = MessageSchema(
        subject="Rent Payment Due",
        recipients=[user_email],
        body=f"Your rent of ${amount} is due",
    )
    await fm.send_message(message)
```

### Phase 3: Document Upload (2-3 hours)

```python
import boto3

@router.post("/documents/upload")
async def upload_document(file: UploadFile, ...):
    s3 = boto3.client('s3')
    s3.upload_fileobj(
        file.file,
        settings.AWS_S3_BUCKET,
        f"documents/{file.filename}"
    )
    return {"file_url": f"https://..."}
```

### Phase 4: Advanced Analytics (4-6 hours)

- Monthly revenue reports
- Landlord income breakdown
- Tax report generation
- Payment trends

### Phase 5: Mobile App (8-12 hours)

- React Native frontend
- Share API with web app
- iOS & Android builds
- Push notifications

### Phase 6: Automated Workflows (4-6 hours)

- Automatic rent reminders (Celery)
- Late payment notifications
- Automatic declaration reminders
- Monthly statement generation

---

## 🔒 Security Enhancements

### Recommended (Before Production)

1. **Rate Limiting** (Slowapi)

```python
from slowapi import Limiter
from slowapi.util import get_remote_address

limiter = Limiter(key_func=get_remote_address)
app = FastAPI()
app.state.limiter = limiter

@app.get("/api/endpoint")
@limiter.limit("5/minute")
def limited_endpoint(...):
    pass
```

2. **HTTPS Redirect** (Automatic on Vercel/Render)

3. **Secrets Rotation** (Monthly)

4. **API Key Versioning** (For future integrations)

### Nice-to-Have

- [ ] Two-factor authentication
- [ ] OAuth2 integration
- [ ] API usage monitoring
- [ ] DDoS protection
- [ ] Audit logging

---

## ⚡ Performance Optimization Tips

### Database

```python
# Add indexes on frequently queried columns
class Property(Base):
    __tablename__ = "properties"
    landlord_id = Column(Integer, ForeignKey("landlord_profiles.id"), index=True)
    city = Column(String(100), index=True)
```

### Caching (Redis)

```python
from redis import Redis

redis = Redis(host='localhost', port=6379)

# Cache dashboard stats
@router.get("/dashboard/landlord")
async def get_dashboard(current_user: dict, db: Session):
    cache_key = f"dashboard:{current_user['user_id']}"
    cached = redis.get(cache_key)
    if cached:
        return json.loads(cached)
    # Fetch and cache
```

### Frontend

- Already optimized with Vite
- Code splitting works automatically
- Lazy loading for routes

### API Pagination

```python
# Add limit/offset to list endpoints
@router.get("/payments/")
def get_payments(limit: int = 50, offset: int = 0, ...):
    return db.query(Payment).limit(limit).offset(offset).all()
```

---

## 🧪 Testing Checklist

### Manual Testing

- [ ] Sign up as landlord
- [ ] Sign up as tenant
- [ ] Create property
- [ ] Assign tenant
- [ ] Submit declaration
- [ ] Process payment
- [ ] Check commission calculation
- [ ] View dashboard stats
- [ ] Submit issue
- [ ] Receive notification
- [ ] Login/logout works
- [ ] Role-based access works

### API Testing

- [ ] All endpoints return correct status codes
- [ ] Auth endpoints issue valid tokens
- [ ] Protected endpoints reject missing token
- [ ] Role-based endpoints reject wrong role
- [ ] Payment fails without declaration
- [ ] Commission calculated correctly

### Load Testing (Future)

```bash
# Using Apache Bench
ab -n 1000 -c 10 http://localhost:8000/health

# Using Locust (Python)
# See requirements for loadtesting approach
```

---

## 📊 Monitoring & Logging

### Add Structured Logging

```python
import logging
import json

logger = logging.getLogger(__name__)

@router.post("/payments/")
def process_payment(...):
    logger.info(json.dumps({
        "event": "payment_processed",
        "lease_id": lease_id,
        "amount": amount,
        "commission": commission_amount
    }))
```

### Monitor on Render

- Dashboard shows CPU, memory, requests
- Logs visible in real-time
- Alerts available for errors

### Monitor on Vercel

- Function performance monitoring
- Error reporting
- Analytics dashboard

---

## 🎓 Learning Resources

### Backend (FastAPI)

- https://fastapi.tiangolo.com
- https://sqlalchemy.org
- https://pydantic-docs.helpmanual.io

### Frontend (React)

- https://react.dev
- https://zustand-demo.pmnd.rs
- https://vitejs.dev

### Database (PostgreSQL)

- https://www.postgresql.org/docs
- https://supabase.com/docs
- https://vercel.com/docs/storage/vercel-postgres

### Deployment

- https://vercel.com/docs
- https://render.com/docs
- https://railway.app/docs

---

## 🚨 Common Issues & Solutions

### Issue: "Monthly declaration must be completed first"

**Cause**: Payment without declaration
**Solution**: User must submit declaration before paying
**Expected behavior**: Feature is working correctly - this is intentional!

### Issue: Commission not calculated

**Cause**: `COMMISSION_RATE` not set
**Solution**: Check `.env` file, set `COMMISSION_RATE=0.15`
**Result**: All future payments will use this rate

### Issue: Can't assign tenant

**Cause**: Tenant profile doesn't exist yet
**Solution**: Tenant must sign up first, then can be assigned
**Database query**:

```sql
SELECT * FROM tenant_profiles WHERE user_id = X;
```

### Issue: Token expired

**Cause**: Token older than `ACCESS_TOKEN_EXPIRE_MINUTES`
**Solution**: Login again to get new token
**Default**: 24 hours (1440 minutes)

---

## 💡 Quick Wins for v1.1

- [ ] Password reset endpoint
- [ ] User profile edit
- [ ] Property preview images
- [ ] Search properties by city
- [ ] Filter issues by status
- [ ] Export payment reports
- [ ] Bulk message tenants
- [ ] Property occupancy calendar

---

## 🎯 Success Metrics

After deployment, track:

```
✓ User Signups
✓ Login Rate
✓ Payment Completion Rate
✓ Declaration Completion Rate
✓ Issue Resolution Time
✓ Platform Commission Earned
✓ User Retention
✓ API Response Time (<200ms)
✓ Uptime (>99.9%)
✓ Support Tickets
```

---

## 🤝 Contributing & Extending

### Code Style

- Follow PEP 8 for Python
- Use type hints
- Write docstrings
- Keep functions small & focused

### Adding Features

1. Create feature branch
2. Follow existing patterns
3. Add tests
4. Update documentation
5. Submit PR

### Reporting Issues

Include:

- Steps to reproduce
- Expected behavior
- Actual behavior
- Browser/OS version
- Error logs

---

## 📞 Support

Need help?

1. Check docs/ folder
2. Check QUICKSTART.md
3. Search issues
4. Create new issue with details

---

Good luck with your MVP! 🚀
