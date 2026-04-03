# Property Management System - Architecture Overview

## System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                      Frontend (React)                            │
│                    Deployed on Vercel                            │
│  - Role-based UI (Landlord / Tenant)                             │
│  - Pages: Login, Dashboard, Properties, Payments                 │
│  - Services: API client, State management (Zustand)              │
└─────────────────┬───────────────────────────────────────────────┘
                  │
                  │ HTTPS
                  │
┌─────────────────▼───────────────────────────────────────────────┐
│                   Backend (FastAPI)                              │
│              Deployed on Render/Railway/Fly.io                   │
│  - RESTful API with JWT authentication                           │
│  - Routers: Auth, Properties, Payments, Declarations, Issues     │
│  - Services: Business logic, Commission calculation              │
│  - Models: SQLAlchemy ORM models                                 │
└─────────────────┬───────────────────────────────────────────────┘
                  │
                  │ PostgreSQL
                  │
┌─────────────────▼───────────────────────────────────────────────┐
│                   Database (PostgreSQL)                          │
│            Vercel Postgres or Supabase                           │
│  - Users, Properties, Leases, Payments                           │
│  - Declarations, Issues, Notifications                           │
│  - Commissions, Config                                           │
└─────────────────────────────────────────────────────────────────┘
```

## Database Schema

### Core Tables

- **users**: User accounts with role-based access
- **landlord_profiles**: Landlord-specific data
- **tenant_profiles**: Tenant-specific data
- **properties**: Rental properties
- **leases**: Tenant-property relationships
- **payments**: Rent payment tracking with commission split
- **commissions**: Platform earnings tracking

### Feature Tables

- **monthly_declarations**: Mandatory pre-payment declarations
- **issue_declarations**: Maintenance and complaint tracking
- **documents**: Lease and legal documents
- **notifications**: In-app notifications
- **platform_config**: Configuration and settings

## API Endpoints

### Authentication

- `POST /auth/signup` - Register new user
- `POST /auth/login` - Login and get JWT token
- `GET /auth/me` - Get current user info

### Properties

- `POST /properties/` - Create property (landlord)
- `GET /properties/` - List landlord's properties
- `GET /properties/{id}` - Get property details
- `PUT /properties/{id}` - Update property
- `DELETE /properties/{id}` - Delete property
- `POST /properties/{id}/assign-tenant` - Assign tenant to property

### Payments

- `POST /payments/` - Process payment (requires declaration)
- `GET /payments/{lease_id}` - Get payment history
- `GET /payments/check-declaration/{lease_id}/{month}` - Check declaration status

### Declarations

- `POST /declarations/monthly` - Submit monthly declaration
- `GET /declarations/monthly/{lease_id}` - Get declarations for lease
- `GET /declarations/monthly/{lease_id}/{month}` - Get specific month declaration

### Issues

- `POST /issues/` - Submit issue (tenant)
- `GET /issues/property/{property_id}` - Get property issues (landlord)
- `PUT /issues/{id}` - Update issue status (landlord)

### Dashboard

- `GET /dashboard/landlord` - Landlord statistics
- `GET /dashboard/tenant` - Tenant statistics
- `GET /dashboard/earnings` - Platform earnings

## Commission System

**Default Rate**: 15% (configurable in `.env`)

**Payment Flow**:

1. Tenant submits monthly declaration (MANDATORY)
2. Tenant initiates payment for amount: $X
3. Platform calculates:
   - Commission: $X × 0.15 = $C
   - Landlord receives: $X - $C = $L
4. Payment record created with all amounts
5. Commission record tracked separately

**Example**:

- Lease rent: $1000
- Tenant pays: $1000
- Platform commission (15%): $150
- Landlord receives: $850

## Key Features

### 1. Authentication

- JWT-based authentication
- Role-based access control (Landlord/Tenant)
- Secure password hashing with bcrypt

### 2. Property Management

- Create, edit, delete properties
- Assign tenants to properties
- Track multiple tenants per property

### 3. Payment System

- Mandatory monthly declaration before payment
- Automatic commission calculation
- Payment history tracking
- Commission split transparency

### 4. Monthly Declaration (CRITICAL)

- Tenant confirms property condition
- Before payment can be processed
- Backend enforces validation
- Creates audit trail

### 5. Issue Management

- Tenant can report maintenance issues
- Landlord receives notifications
- Status tracking (open, in progress, resolved)
- Category and urgency levels

### 6. Notifications

- In-app notification system
- Types: payment, issue, declaration, rent due
- Read/unread status tracking

## Deployment Flow

### Local Development

```bash
# Backend
cd backend
pip install -r requirements.txt
python -m uvicorn app.main:app --reload

# Frontend
cd frontend
npm install
npm run dev
```

### Production Deployment

**Frontend (Vercel)**:

1. Connect GitHub repository
2. Set environment variables in Vercel dashboard
3. Auto-deploy on push to main

**Backend (Render/Railway/Fly.io)**:

1. Connect GitHub repository
2. Set DATABASE_URL in environment variables
3. Auto-deploy on push

**Database (Vercel Postgres or Supabase)**:

1. Create PostgreSQL instance
2. Run migrations
3. Set DATABASE_URL in backend environment

## Environment Variables

### Backend (.env)

```
DATABASE_URL=postgresql://user:pass@host:5432/dbname
SECRET_KEY=your-secret-key
COMMISSION_RATE=0.15
CORS_ORIGINS=["https://yourapp.vercel.app"]
STRIPE_SECRET_KEY=sk_test_...
AWS_ACCESS_KEY_ID=...
AWS_SECRET_ACCESS_KEY=...
AWS_S3_BUCKET=...
```

### Frontend (.env)

```
VITE_API_URL=https://api.yourdomain.com
```

## Demo Scenario

### Landlord Flow

1. Sign up as landlord
2. Create a property
3. View dashboard (0 properties initially)
4. Add new property with details
5. Dashboard updates to show 1 property

### Tenant Flow

1. Sign up as tenant
2. View tenant dashboard
3. Switch to property detail page
4. Submit mandatory monthly declaration
5. View "Payment Ready" status
6. Tenant can now pay rent (payment processing simulated)

## Security Considerations

1. **Authentication**: JWT tokens with expiration
2. **Authorization**: Role-based access control
3. **Password**: Bcrypt hashing
4. **Database**: SQL parameterization (SQLAlchemy ORM)
5. **CORS**: Configured for allowed origins
6. **Secrets**: Environment variables for sensitive data

## Future Enhancements

1. **Payment Integration**: Stripe integration for real payments
2. **Email Notifications**: Send notifications via email
3. **Document Upload**: S3/Cloud storage for lease PDFs
4. **Analytics**: Advanced reporting and analytics
5. **SMS Notifications**: Send SMS alerts
6. **Multi-currency**: Support multiple currencies
7. **Mobile App**: React Native mobile app
8. **Two-Factor Auth**: Enhanced security
9. **Audit Logs**: Complete audit trail
10. **Advanced Reporting**: For landlords and admins
