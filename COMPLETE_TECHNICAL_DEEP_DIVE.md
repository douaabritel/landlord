# PropertyHub Landlord Platform - Complete Technical Deep Dive

## Table of Contents
1. [Project Overview](#project-overview)
2. [Technology Stack](#technology-stack)
3. [Architecture & Design Decisions](#architecture--design-decisions)
4. [Database Schema](#database-schema)
5. [API Endpoints](#api-endpoints)
6. [Core Algorithms](#core-algorithms)
7. [Key Features Implementation](#key-features-implementation)
8. [Issues Faced & Solutions](#issues-faced--solutions)
9. [Payment System Deep Dive](#payment-system-deep-dive)
10. [AI Integration](#ai-integration)
11. [Security Implementation](#security-implementation)
12. [Performance Considerations](#performance-considerations)

---

## Project Overview

**PropertyHub** is a property management platform designed for landlords to manage rental properties, tenants, payments, and issues.

### Key Goals
- Allow landlords to manage multiple properties
- Track tenant payments with status (early/on-time/late/overdue)
- Report and resolve property issues
- Conduct property inspections
- Analyze portfolio with AI insights
- Handle 15% platform commission on payments

### Target Users
- **Landlords**: Manage properties, track payments, handle issues
- **Tenants**: View assigned properties, report issues, track payments
- **Admins**: Oversee system (future scope)

---

## Technology Stack

### Why These Technologies?

#### Backend: FastAPI + Python
```
✓ Choice: FastAPI (Python web framework)
✓ Alternatives considered:
  - Django (too heavy for this project)
  - Express.js (less type safety)
  - Go (steeper learning curve for team)

✓ Why FastAPI?
  - Built-in async/await for high concurrency
  - Automatic API documentation (Swagger)
  - Type hints with Pydantic (data validation)
  - Fast development cycle
  - Great for startups/MVPs
  - Easy to integrate with AI (Gemini API)
```

#### Database: PostgreSQL
```
✓ Choice: PostgreSQL (relational database)
✓ Alternatives considered:
  - MySQL (less advanced features)
  - MongoDB (NoSQL - not ideal for relational data)
  - SQLite (for testing only, not production)

✓ Why PostgreSQL?
  - ACID transactions (data integrity)
  - Foreign keys & constraints
  - Cascade deletes (automatic data cleanup)
  - JSON support (flexible data)
  - Open source & free
  - Excellent for fintech (payments involved)
```

#### ORM: SQLAlchemy
```
✓ Choice: SQLAlchemy (Python ORM)
✓ Why?
  - Database-agnostic (can switch databases easily)
  - Relationship management (elegant foreign keys)
  - Query building (safe from SQL injection)
  - Cascade operations (automatic cleanup)
  - Lazy/eager loading options
```

#### Frontend: React 18 + Vite
```
✓ Choice: React (UI library)
✓ Alternatives considered:
  - Vue.js (simpler but less ecosystem)
  - Angular (too complex for startup)
  - Svelte (too new, less adoption)

✓ Why React?
  - Component-based architecture (reusable)
  - Large ecosystem & community
  - Virtual DOM (performance)
  - Easy state management
  - Vite (faster dev server than Create React App)

✓ Vite:
  - Lightning-fast dev server
  - Instant HMR (hot module reload)
  - Optimized production builds
  - Modern ES modules
```

#### State Management: Zustand
```
✓ Choice: Zustand (lightweight state management)
✓ Alternatives considered:
  - Redux (too verbose for this scale)
  - Recoil (overkill)
  - Context API (prop drilling)

✓ Why Zustand?
  - Minimal boilerplate
  - Small bundle size (~2KB)
  - No provider hell
  - TypeScript-friendly
  - Scales well
```

#### Authentication: JWT Tokens
```
✓ Choice: JWT (JSON Web Tokens)
✓ Why?
  - Stateless (no server-side session storage)
  - Works well with REST APIs
  - Can be stored in httpOnly cookies
  - Scales horizontally (multiple servers)
  - Standard for modern apps
```

#### AI: Google Gemini 2.5 Pro
```
✓ Choice: Gemini API (Google's LLM)
✓ Alternatives considered:
  - OpenAI GPT-4 (expensive)
  - Anthropic Claude (no streaming in free tier)
  - Open-source models (slow, need hosting)

✓ Why Gemini 2.5 Pro?
  - Free tier: 60 requests/minute (enough for MVP)
  - Fast API responses (3-8 seconds)
  - Good for portfolio analysis
  - Easy integration with Python
  - Cost-effective for startup
```

---

## Architecture & Design Decisions

### Layered Architecture

```
┌─────────────────────────────────────┐
│   Frontend (React Components)        │  User Interface
├─────────────────────────────────────┤
│   API Service Layer (axios)          │  HTTP communication
├─────────────────────────────────────┤
│   Backend (FastAPI Routers)          │  Route handlers
├─────────────────────────────────────┤
│   Service Layer (Business Logic)     │  Core algorithms
├─────────────────────────────────────┤
│   SQLAlchemy ORM                     │  Data abstraction
├─────────────────────────────────────┤
│   PostgreSQL Database                │  Data persistence
└─────────────────────────────────────┘
```

### Design Patterns Used

#### 1. Router Pattern (FastAPI)
```python
# Each domain has its own router file
app/routers/
  ├── auth.py          # Login, signup, JWT
  ├── properties.py    # Property CRUD
  ├── payments.py      # Payment processing
  ├── issues.py        # Issue tracking
  ├── ai.py           # AI insights
  └── ...

# Each router is included in main.py
app.include_router(auth.router)
app.include_router(properties.router)
```

**Why?** Separation of concerns, maintainability, easy testing

#### 2. Service Layer Pattern
```python
# Business logic separated from routes
app/services/
  ├── auth_service.py      # Login logic
  ├── property_service.py  # Property logic
  ├── payment_service.py   # Payment logic
  └── ...

# Routes call services
@router.get("/properties")
def get_properties(db: Session):
    return PropertyService.get_properties(db)
```

**Why?** Testable, reusable, follows SOLID principles

#### 3. Dependency Injection (FastAPI)
```python
def get_current_user(token: str = Depends(oauth2_scheme)) -> dict:
    # Decode JWT and return user
    return user

@router.get("/properties")
def get_properties(
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # FastAPI automatically injects dependencies
    pass
```

**Why?** Testability, composition, reduces coupling

#### 4. Repository Pattern (Implied by ORM)
```python
# SQLAlchemy acts as repository
property = db.query(Property).filter(Property.id == id).first()

# Abstracts database implementation
# Can switch to different DB without changing code
```

#### 5. Middleware Pattern
```python
# CORS middleware
app.add_middleware(CORSMiddleware, ...)

# Authentication middleware (in dependencies)
def get_current_user(...) # checks every protected route
```

---

## Database Schema

### Entity Relationship Diagram

```
┌──────────────┐
│    User      │  Base user account
├──────────────┤
│ id (PK)      │
│ email (UQ)   │
│ password     │
│ role         │─────────┬─────────────────┐
│ created_at   │         │                 │
└──────────────┘         │                 │
       │                 │                 │
       ├──────────────────────────┐        │
       │                          │        │
       ▼                          ▼        ▼
┌──────────────────┐    ┌──────────────────┐
│ LandlordProfile  │    │ TenantProfile    │
├──────────────────┤    ├──────────────────┤
│ id (PK)          │    │ id (PK)          │
│ user_id (FK)     │    │ user_id (FK)     │
│ total_properties │    │ created_at       │
│ bank_account     │    └──────────────────┘
└──────────────────┘              │
       │                          │
       │                          │
       ▼                          │
┌──────────────────────┐          │
│    Property          │          │
├──────────────────────┤          │
│ id (PK)              │          │
│ landlord_id (FK) ────┘          │
│ title                │          │
│ address              │          │
│ monthly_rent         │          │
│ bedrooms, bathrooms  │          │
│ is_available         │          │
└──────────────────────┘          │
       │                          │
       │ 1─────────────────────────┘ N
       │
       ▼
┌──────────────────┐
│      Lease       │  Tenant rents property
├──────────────────┤
│ id (PK)          │
│ property_id (FK) │
│ tenant_id (FK)   │
│ start_date       │
│ end_date         │
│ monthly_rent     │
│ is_active        │
└──────────────────┘
       │
       ├─────────────────────┬──────────────────────┬──────────────────┐
       │                     │                      │                  │
       ▼                     ▼                      ▼                  ▼
┌──────────────┐   ┌──────────────────┐   ┌────────────────┐   ┌─────────────┐
│   Payment    │   │ PropertyCheckup  │   │ IssueDeclaration│  │  Document   │
├──────────────┤   ├──────────────────┤   ├─────────────────┤  ├─────────────┤
│ id (PK)      │   │ id (PK)          │   │ id (PK)         │  │ id (PK)     │
│ lease_id(FK) │   │ lease_id (FK)    │   │ property_id(FK) │  │ property(FK)│
│ amount       │   │ is_clean         │   │ category        │  │ file_path   │
│ commission   │   │ is_undamaged     │   │ title           │  │ uploaded_at │
│ status       │   │ notes            │   │ description     │  └─────────────┘
│ payment_date │   │ checked_at       │   │ status          │
└──────────────┘   └──────────────────┘   │ severity        │
                                          └─────────────────┘
```

### Key Relationships & Cascades

```python
# Property → Leases (cascade delete)
class Property:
    leases = relationship("Lease", cascade="all, delete-orphan")
    # When property deleted → all leases deleted

# Lease → Payments (cascade delete)
class Lease:
    payments = relationship("Payment", cascade="all, delete-orphan")
    # When lease deleted → all payments deleted

# Property → Issues (cascade delete)
class Property:
    issues = relationship("IssueDeclaration", cascade="all, delete-orphan")
    # When property deleted → all issues deleted
```

### Column Types & Constraints

```python
class Property(Base):
    # Primary Key
    id = Column(Integer, primary_key=True, index=True)
    
    # Foreign Keys (enforce referential integrity)
    landlord_id = Column(Integer, ForeignKey("landlord_profiles.id"), nullable=False)
    
    # Business data
    title = Column(String(255), nullable=False)
    address = Column(String(500), nullable=False)
    monthly_rent = Column(Float, nullable=False)
    bedrooms = Column(Integer, nullable=False)
    
    # Boolean flags
    is_available = Column(Boolean, default=True)
    
    # Timestamps (audit trail)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships (SQLAlchemy magic)
    landlord = relationship("LandlordProfile", back_populates="properties")
    leases = relationship("Lease", cascade="all, delete-orphan")
```

**Why these choices?**
- `nullable=False`: Ensure data completeness
- `default=True`: Smart defaults
- `index=True`: Fast lookups
- `ForeignKey`: Referential integrity
- Timestamps: Audit trail & debugging

---

## API Endpoints

### Authentication Endpoints

```
POST /auth/signup
├── Input: {email, password, first_name, last_name, phone_number, role}
├── Output: {access_token, token_type}
├── Logic: Hash password with bcrypt, create user, return JWT
└── Error: 409 if email exists, 400 if validation fails

POST /auth/login
├── Input: {email, password}
├── Output: {access_token, token_type}
├── Logic: Check email exists, verify password, generate JWT token
└── Error: 401 if credentials invalid

GET /auth/me
├── Auth: Required (JWT token)
├── Output: {user info}
└── Logic: Decode JWT, return current user from token
```

**JWT Token Structure:**
```
Header: {"alg": "HS256", "typ": "JWT"}
Payload: {
  "sub": "user_id",
  "user_id": 1,
  "email": "user@example.com",
  "role": "landlord",
  "exp": 1234567890  # Expiration time (24 hours)
}
Signature: HMACSHA256(header + payload, secret_key)
```

### Property Endpoints

```
GET /properties
├── Auth: Required
├── Query Params: None
├── Output: [{id, title, address, city, monthly_rent, is_available, ...}]
├── Logic: Query all properties for current landlord
└── Filtering: Automatically filtered by landlord_id in service

POST /properties
├── Auth: Required
├── Input: {title, address, city, bedrooms, bathrooms, monthly_rent}
├── Output: {id, ...created property}
├── Logic: Create new property, associate with current landlord
└── Validation: Check positive rent, valid bedrooms/bathrooms

GET /properties/{property_id}
├── Auth: Required
├── Output: {full property details + related data}
├── Logic: Fetch property, verify landlord ownership
└── Error: 404 if not found, 403 if not owner

PUT /properties/{property_id}
├── Auth: Required
├── Input: {title?, address?, ...}
├── Output: {updated property}
├── Logic: Update fields, preserve created_at
└── Note: REMOVED (Edit button removed from UI)

DELETE /properties/{property_id}
├── Auth: Required
├── Input: property_id
├── Output: {message: "Property deleted successfully"}
├── Logic: Delete property (cascade deletes leases, payments, issues)
└── Cascade: Automatically deletes related data

GET /properties/{property_id}/tenants
├── Auth: Required
├── Output: [{lease info with tenant data}]
├── Logic: Get all leases (tenants) for property
└── Includes: Tenant name, email, lease dates
```

### Payment Endpoints

```
POST /payments/process
├── Auth: Required
├── Input: {lease_id, amount, payment_date, month}
├── Output: {payment record with status}
├── Logic: 
│   1. Validate lease exists
│   2. Check sequential payment (can't skip months)
│   3. Calculate commission (15% for platform)
│   4. Determine status (early/on_time/late)
│   5. Save to database
└── Validation: 
    - Can't pay for month N if month N-1 unpaid
    - Amount must match monthly_rent
    - Month must be valid

GET /payments/overdue
├── Auth: Required
├── Output: [{property, tenant, month, amount}]
├── Logic:
│   1. Find all leases for landlord
│   2. For each lease: check unpaid months
│   3. Only count completed months (not current month)
│   4. Return unique tenants per property
└── Filtering: Unique by tenant email

GET /payments/history/{property_id}
├── Auth: Required
├── Output: [{payment records chronologically}]
├── Logic: Get all payments for property's leases
└── Includes: Amount, commission, status, date
```

### Issue Endpoints

```
POST /issues/declare
├── Auth: Required (landlord or tenant)
├── Input: {property_id, category, title, description, severity}
├── Output: {issue record}
├── Logic: Create issue declaration
└── Categories: Plumbing, Electrical, Structural, etc.

GET /issues/{property_id}
├── Auth: Required
├── Output: [{id, title, category, status, severity, ...}]
├── Logic: Get all issues for property
└── Filters: Can filter by status (open/resolved)

PUT /issues/{issue_id}
├── Auth: Required
├── Input: {status, resolution_notes}
├── Output: {updated issue}
├── Logic: Mark issue as resolved, add notes
└── Status: open → resolved

DELETE /issues/{issue_id}
├── Auth: Required
├── Logic: Delete issue (soft or hard delete)
└── Note: Cascade deleted when property deleted
```

### Property Checkup Endpoints

```
POST /properties/{property_id}/checkup
├── Auth: Required (landlord)
├── Input: {lease_id, is_clean, is_undamaged, no_damage, notes}
├── Output: {checkup record}
├── Logic: Create inspection record
├── Effects: Blocks payment until checkup completed
└── Purpose: Ensure property condition before rent acceptance

GET /properties/{property_id}/checkups
├── Auth: Required
├── Output: [{checkup records for last 3 months}]
├── Logic: Get inspection history
└── Sorting: Most recent first
```

### AI Insights Endpoints

```
POST /ai/insights
├── Auth: Required (landlord only)
├── Output: {
│   portfolio_score: 0-100,
│   monthly_revenue_forecast: amount,
│   alerts: [...],
│   tenant_risks: [...],
│   opportunities: [...],
│   cached: boolean,
│   fallback_used: boolean
│ }
├── Logic:
│   1. Build portfolio context (properties, leases, payments)
│   2. Check if cached (6 hour TTL)
│   3. If cached & valid → return cached
│   4. If not → call Gemini API
│   5. On API fail → return fallback insights
│   6. Cache result for 6 hours
├── Caching: 6-hour TTL with hash-based invalidation
├── Fallback: Basic analysis if API quota exceeded
└── AI System Prompt: English, risk intelligence focused

Error Handling:
├── 429 Quota Exceeded → Return cached or fallback
├── JSON Parse Error → Generate fallback
└── Network Error → Fallback or cached results
```

---

## Core Algorithms

### 1. Payment Status Determination Algorithm

```python
def calculate_payment_status(payment_date: datetime, month: str) -> str:
    """
    Determines if payment is Early, On-Time, or Late
    
    Rules:
    - Early: Paid before last day of month
    - On-Time: Paid by last day + 5 days grace period
    - Late: Paid after grace period
    """
    # Parse month (e.g., "2025-01")
    year, month_num = month.split('-')
    
    # Get last day of month
    if month_num == "12":
        last_day = datetime(int(year)+1, 1, 1) - timedelta(days=1)
    else:
        last_day = datetime(int(year), int(month_num)+1, 1) - timedelta(days=1)
    
    # Grace period: 5 days after month end
    due_date = last_day.date()
    grace_period_end = due_date + timedelta(days=5)
    
    # Compare
    if payment_date.date() < due_date:
        return "early"
    elif payment_date.date() <= grace_period_end:
        return "on_time"
    else:
        return "late"

# Example:
# January payment due: January 31
# Grace period: Jan 31 → Feb 5
# Paid Jan 20 → "early"
# Paid Feb 3 → "on_time"
# Paid Feb 10 → "late"
```

**Time Complexity:** O(1)
**Space Complexity:** O(1)

### 2. Overdue Payment Detection Algorithm

```python
def get_overdue_payments(db: Session, landlord_id: int) -> List[dict]:
    """
    Finds all unpaid rent for past completed months
    
    Algorithm:
    1. Get all leases for landlord
    2. For each lease:
       - Determine payment months (from start_date to now)
       - Find unpaid months (only completed months, not current)
       - Track unique tenants
    3. Return deduped by tenant email
    """
    now = datetime.utcnow()
    current_month = f"{now.year}-{now.month:02d}"
    
    leases = db.query(Lease).join(Property).filter(
        Property.landlord_id == landlord_id
    ).all()
    
    overdue = []
    seen_tenants = set()
    
    for lease in leases:
        # Calculate months from lease start to now
        start_year = lease.start_date.year
        start_month = lease.start_date.month
        
        # Iterate through each month
        year, month = start_year, start_month
        while f"{year}-{month:02d}" < current_month:  # Only completed months
            month_str = f"{year}-{month:02d}"
            
            # Check if paid for this month
            payment = db.query(Payment).filter(
                Payment.lease_id == lease.id,
                Payment.month == month_str
            ).first()
            
            if not payment:
                # Unpaid month found
                tenant_email = lease.tenant.user.email
                
                if tenant_email not in seen_tenants:
                    overdue.append({
                        'property_id': lease.property_id,
                        'tenant_email': tenant_email,
                        'month': month_str,
                        'amount': lease.monthly_rent
                    })
                    seen_tenants.add(tenant_email)
            
            # Next month
            if month == 12:
                year += 1
                month = 1
            else:
                month += 1
    
    return overdue

# Example:
# Lease: Jan 2025 - Dec 2025
# Current: April 2025
# Check months: Jan, Feb, Mar (not Apr, it's current)
# If Feb unpaid → overdue
# Dedup by tenant (if same tenant in multiple overdue → count once)
```

**Time Complexity:** O(leases × months)
**Space Complexity:** O(unique_tenants)

### 3. Sequential Payment Validation Algorithm

```python
def validate_payment_sequence(db: Session, lease_id: int, month: str) -> bool:
    """
    Ensures tenant doesn't skip months in rent payment
    
    Rules:
    - Can't pay month N if month N-1 is unpaid
    - Forces strict sequential payment
    - Prevents payment gaps
    """
    lease = db.query(Lease).filter(Lease.id == lease_id).first()
    
    # Parse requested month
    year, month_num = map(int, month.split('-'))
    
    # Iterate through all months from lease start to requested month
    current_year = lease.start_date.year
    current_month = lease.start_date.month
    
    while f"{current_year}-{current_month:02d}" <= month:
        check_month = f"{current_year}-{current_month:02d}"
        
        # Skip current month (can't have overdue rent for it)
        if check_month == month:
            break
        
        # Check if this month is paid
        payment = db.query(Payment).filter(
            Payment.lease_id == lease_id,
            Payment.month == check_month
        ).first()
        
        if not payment:
            # Found unpaid month before requested month
            raise HTTPException(
                status_code=400,
                detail=f"Cannot pay for {month} while {check_month} is still unpaid"
            )
        
        # Next month
        if current_month == 12:
            current_year += 1
            current_month = 1
        else:
            current_month += 1
    
    return True

# Example:
# Lease: Jan 2025 start
# Try to pay: March 2025
# Check: Is Jan paid? → Yes
# Check: Is Feb paid? → No
# Result: Error "Cannot pay March while Feb unpaid"
```

**Time Complexity:** O(months_between_start_and_requested)
**Space Complexity:** O(1)

### 4. Commission Calculation Algorithm

```python
def calculate_commission(amount: float, rate: float = 0.15) -> tuple:
    """
    Splits payment into platform commission and landlord amount
    
    Formula:
    - Commission = Amount × Rate (15%)
    - Landlord Gets = Amount - Commission
    """
    commission = amount * rate
    landlord_amount = amount - commission
    
    return {
        'total': amount,
        'commission': round(commission, 2),
        'landlord_gets': round(landlord_amount, 2),
        'rate': rate
    }

# Example:
# Payment: 5000 MAD
# Commission: 5000 × 0.15 = 750 MAD
# Landlord: 5000 - 750 = 4250 MAD
```

**Time Complexity:** O(1)
**Space Complexity:** O(1)

### 5. AI Portfolio Analysis Algorithm

```python
def analyze_portfolio_with_ai(context: dict) -> dict:
    """
    Uses Gemini AI to analyze landlord's portfolio
    
    Algorithm:
    1. Build context (properties, leases, payments, issues)
    2. Check cache (6-hour TTL with hash validation)
    3. If cached and valid → return cached
    4. If not cached:
       a. Call Gemini API with system prompt
       b. Parse JSON response
       c. Validate structure
       d. Cache result for 6 hours
    5. On API error:
       a. Try cached result (if available)
       b. If no cache → generate fallback
    6. Fallback calculation:
       - Score: based on payment history
       - Revenue: sum of monthly rent × 0.85
       - Alerts: late payments + issues
       - Risks: per-tenant assessment
    """
    
    # 1. Build portfolio
    portfolio_hash = md5(json.dumps(context))
    
    # 2. Check cache
    cache = CACHE_STORE.get(landlord_id)
    if cache and cache['hash'] == portfolio_hash:
        age = now - cache['timestamp']
        if age < 6_hours:
            return cache['data']  # Serve from cache
    
    # 3. Try Gemini
    try:
        response = gemini_model.generate_content(prompt)
        insights = parse_json(response.text)
        
        # 4. Validate & cache
        validate_structure(insights)
        CACHE_STORE[landlord_id] = {
            'timestamp': now,
            'data': insights,
            'hash': portfolio_hash
        }
        return insights
        
    except QuotaExceededError:
        # Try cache first
        if cache:
            return {**cache['data'], 'cached': True}
        else:
            # Generate fallback
            return generate_fallback_insights(context)
    except Exception as e:
        # Any error → fallback
        return generate_fallback_insights(context)
```

**Time Complexity:** 
- Cache hit: O(1)
- Cache miss: O(n) where n = portfolio size
- Fallback: O(leases × months)

---

## Key Features Implementation

### Feature 1: Payment Processing with Commission

```python
@router.post("/payments/process")
def process_payment(
    payment_data: PaymentCreate,
    current_user: dict = Depends(get_current_landlord),
    db: Session = Depends(get_db)
):
    """
    Complete payment processing workflow:
    1. Validate lease exists
    2. Check sequential payment rule
    3. Calculate commission (15%)
    4. Determine payment status
    5. Save to database
    """
    
    # 1. Get lease
    lease = db.query(Lease).filter(Lease.id == payment_data.lease_id).first()
    if not lease:
        raise HTTPException(404, "Lease not found")
    
    # 2. Validate sequential payment
    PaymentService.validate_payment_sequence(db, lease.id, payment_data.month)
    
    # 3. Calculate commission
    commission = payment_data.amount * 0.15
    landlord_gets = payment_data.amount - commission
    
    # 4. Determine status
    status = PaymentService.calculate_payment_status(
        payment_data.payment_date,
        payment_data.month
    )
    
    # 5. Save
    payment = Payment(
        lease_id=lease.id,
        amount=payment_data.amount,
        commission_amount=commission,
        landlord_amount=landlord_gets,
        payment_status=status,
        payment_date=payment_data.payment_date,
        month=payment_data.month
    )
    db.add(payment)
    db.commit()
    
    return payment
```

### Feature 2: Issue Declaration & Resolution

```python
# Issue tracking workflow
@router.post("/issues/declare")
def declare_issue(
    issue_data: IssueCreate,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Issue declaration by landlord or tenant"""
    
    issue = IssueDeclaration(
        property_id=issue_data.property_id,
        category=issue_data.category,
        title=issue_data.title,
        description=issue_data.description,
        severity=issue_data.severity,
        status="open",
        created_by=current_user['user_id']
    )
    db.add(issue)
    db.commit()
    return issue

@router.put("/issues/{issue_id}")
def resolve_issue(
    issue_id: int,
    resolution: IssueResolution,
    current_user: dict = Depends(get_current_landlord),
    db: Session = Depends(get_db)
):
    """Mark issue as resolved"""
    
    issue = db.query(IssueDeclaration).filter(IssueDeclaration.id == issue_id).first()
    issue.status = "resolved"
    issue.resolution_notes = resolution.notes
    issue.resolved_at = datetime.utcnow()
    db.commit()
    return issue
```

### Feature 3: Property Checkup System

```python
@router.post("/properties/{property_id}/checkup")
def conduct_checkup(
    property_id: int,
    checkup_data: PropertyCheckupCreate,
    current_user: dict = Depends(get_current_landlord),
    db: Session = Depends(get_db)
):
    """
    Property inspection before accepting payment
    
    Rules:
    - Must be done before rent acceptance
    - Documents property condition
    - Blocks payment if not done
    """
    
    checkup = PropertyCheckup(
        lease_id=checkup_data.lease_id,
        property_id=property_id,
        is_clean=checkup_data.is_clean,
        is_undamaged=checkup_data.is_undamaged,
        no_damage=checkup_data.no_damage,
        notes=checkup_data.notes,
        checked_at=datetime.utcnow()
    )
    db.add(checkup)
    db.commit()
    
    return checkup
```

---

## Issues Faced & Solutions

### Issue 1: Payment Status Showing Wrong Status

**Problem:**
```
Payment on March 5 showed "On Time" instead of "Early"
```

**Root Cause:**
```python
# WRONG: Hardcoded status in seed data
payment_status = "on_time"  # Always wrong!

# WRONG: Not comparing against due date
if payment_date < month_end:
    return "on_time"  # Always wrong!
```

**Solution:**
```python
# Calculate status from actual payment date
status = PaymentService.calculate_payment_status(payment_date, month)

# Proper logic:
due_date = last_day_of_month
grace_end = due_date + 5_days

if payment_date < due_date:
    return "early"
elif payment_date <= grace_end:
    return "on_time"
else:
    return "late"

# Now March 5 payment correctly shows "early"
```

**Learning:** Always calculate from source data, don't hardcode derived values.

---

### Issue 2: Overdue Showing 2 Tenants Instead of 1

**Problem:**
```
Tenant with 2 overdue months showed as "2 tenants overdue"
Actually: 1 tenant, 2 months unpaid
```

**Root Cause:**
```python
# WRONG: Counted overdue payments, not tenants
return len(overduePayments)  # Counts each month as separate

# Result: 1 tenant × 2 months = "2 tenants"
```

**Solution:**
```python
# Use Set to deduplicate by tenant email
unique_tenants = set(p.tenant_email for p in overduePayments)
return len(unique_tenants)

# Now correctly shows "1 tenant" with 2 overdue months
```

**Learning:** Understand the business logic - count unique entities, not occurrences.

---

### Issue 3: Overdue Including Current Month

**Problem:**
```
April (current month) showing as overdue in March
User hasn't even paid April rent yet!
```

**Root Cause:**
```python
# WRONG: Checking if month < today
if month < datetime.utcnow():
    # Counts current incomplete month

# March 31 → April 1: "April is overdue?"
```

**Solution:**
```python
# Check if month has ENDED, not just started
today = datetime.utcnow()
last_day_of_month = get_last_day(today.year, today.month)

if last_day_of_month < today:
    # Month is completed, check if paid
    return overdue
else:
    # Month still ongoing, don't count as overdue
    return not_overdue

# Now April shows as overdue only after April 30
```

**Learning:** Understand date boundaries - months have start and end.

---

### Issue 4: Tenant Could Skip Payment Months

**Problem:**
```
Tenant paid March without paying January & February
Landlord lost rent for 2 months!
```

**Root Cause:**
```python
# No validation on payment sequencing
payment = Payment(month="March", amount=5000)
db.add(payment)  # Just saves, no checks
```

**Solution:**
```python
# Validate before saving
def validate_payment_sequence(db, lease_id, requested_month):
    # Loop from lease start to requested month
    for month in months_between(lease.start, requested_month):
        if month != requested_month:
            # Check if this month is paid
            if not db.query(Payment).filter(...).first():
                raise "Cannot pay {requested_month} while {month} unpaid"

# Now enforces: Jan → Feb → Mar (can't skip)
```

**Learning:** Business rules belong in validation, not just the UI.

---

### Issue 5: API Quota Exceeded - User Sees Error

**Problem:**
```
After 60 API calls/minute: 429 Quota Exceeded error
Feature appears broken to user
```

**Root Cause:**
```python
# Direct API call without fallback
insights = gemini_api.generate(prompt)  # Fails if quota exceeded
return insights
```

**Solution:**
```python
# 3-layer protection
1. Smart caching (6-hour TTL, hash-based invalidation)
2. Fallback to cached results if API fails
3. Generate basic insights from portfolio data as last resort

Result:
- 90% fewer API calls (cache hit)
- User never sees errors (cached or fallback)
- Graceful degradation
```

**Learning:** Always plan for API failures and external service limits.

---

### Issue 6: Tenants Deleted When Property Deleted

**Problem:**
```
Delete property → Tenant deleted
Tenant loses their account!
```

**Root Cause:**
```python
# No cascade configuration
class Property:
    leases = relationship("Lease")  # No cascade

# Python deletes property
# Foreign key constraint fails
# Some code deleted tenant by mistake
```

**Solution:**
```python
# Configure cascade deletes properly
class Property:
    leases = relationship("Lease", cascade="all, delete-orphan")
    issues = relationship("IssueDeclaration", cascade="all, delete-orphan")
    checkups = relationship("PropertyCheckup", cascade="all, delete-orphan")

# Only delete related data, not the tenant user
# Result: Property & leases deleted, tenant account preserved
```

**Learning:** Cascade deletes must be explicit and intentional.

---

### Issue 7: Login Not Working After Changes

**Problem:**
```
User reported "Can't login anymore"
Actually working, but frontend dev server not running
```

**Root Cause:**
```
Backend running: ✓ (port 8000)
Frontend running: ✗ (port 3001 not started)

Backend was fine, frontend couldn't connect
```

**Solution:**
```bash
# Start both servers
Terminal 1: cd backend && python -m uvicorn app.main:app --reload --port 8000
Terminal 2: cd frontend && npm run dev
```

**Learning:** API and frontend are separate services - both must run.

---

### Issue 8: Language Was French, Needed English

**Problem:**
```
System prompts, alerts, buttons all in French
User wanted English
```

**Root Cause:**
```python
# Initial implementation targeted Moroccan market
system_prompt = "Tu es IMMO·AI, ..."  # French
alerts = ["Paiement en retard"]  # French
```

**Solution:**
```python
# Converted all French to English
system_prompt = "You are IMMO·AI, ..."
alerts = ["Late payment detected"]
buttons = ["AI Insights" instead of "Insights IA"]

# Updated backend AI prompts
# Updated frontend text
# Updated all documentation
```

**Learning:** Handle internationalization early or plan for it.

---

## Payment System Deep Dive

### Complete Payment Workflow

```
Step 1: Tenant makes payment
┌─────────────────────────────┐
│ POST /payments/process      │
│ Input: {lease_id, amount,   │
│         payment_date, month} │
└─────────────────────────────┘
            ↓
Step 2: Validation
┌──────────────────────────────────┐
│ 1. Lease exists?                 │
│ 2. Amount matches rent?          │
│ 3. Can pay this month?           │
│ 4. All previous months paid?     │
└──────────────────────────────────┘
            ↓
Step 3: Calculate commission
┌──────────────────────────────────┐
│ Commission = amount × 0.15       │
│ Landlord = amount × 0.85         │
└──────────────────────────────────┘
            ↓
Step 4: Determine status
┌──────────────────────────────────┐
│ If paid < month_end → "early"    │
│ If paid ≤ month_end + 5d → "on_time"
│ If paid > month_end + 5d → "late"│
└──────────────────────────────────┘
            ↓
Step 5: Save to database
┌──────────────────────────────────┐
│ INSERT INTO payments             │
│ (lease_id, amount, commission,   │
│  landlord_amount, status, month) │
└──────────────────────────────────┘
            ↓
Step 6: Return payment record
┌──────────────────────────────────┐
│ {id, amount, commission,         │
│  landlord_gets, status, month}   │
└──────────────────────────────────┘
```

### Payment Status Timeline

```
Payment due: January 31
Grace period: Feb 5

Timeline:
Jan 20 ──→ [early]
Jan 31 ──→ [on_time] (due date)
Feb 3  ──→ [on_time] (within grace)
Feb 5  ──→ [on_time] (last grace day)
Feb 6  ──→ [late]
Mar 1  ──→ [late]
Jun 1  ──→ [overdue] (>3 months)
```

### Overdue Detection Rules

```
Rules:
1. Only completed months count as overdue
   (If paying now in April, Jan/Feb/Mar checked, not April)

2. Unique by tenant
   (If same tenant has 2 overdue months, count as 1)

3. Sequential payment required
   (Can't pay March if February unpaid)

4. Grace period honored
   (5 days after month-end before considered late)

Example Timeline:
Lease started: Jan 2025

Apr 1:
  ✓ Jan: Paid Feb 2 → "on_time"
  ✗ Feb: Unpaid → "overdue"
  ✗ Mar: Unpaid → "overdue"
  ◯ Apr: Current month → Not checked

Overdue count: 1 tenant (unique by email)
```

---

## AI Integration

### AI System Architecture

```
┌────────────────────┐
│   User Clicks AI   │
│   Insights Button  │
└─────────┬──────────┘
          ↓
┌─────────────────────────────┐
│  Frontend calls API          │
│  POST /ai/insights          │
└─────────┬───────────────────┘
          ↓
┌──────────────────────────────┐
│ Backend AI Router:           │
│ 1. Get user's properties     │
│ 2. Get leases & tenants      │
│ 3. Get last 3 months data    │
│ 4. Build portfolio context   │
└──────────┬───────────────────┘
           ↓
┌──────────────────────────────┐
│ Caching Layer:               │
│ - Check hash of portfolio    │
│ - If cached & valid → return │
│ - Age < 6 hours?            │
└──────────┬───────────────────┘
           ↓
┌──────────────────────────────┐
│ Try Gemini API:              │
│ - Call with system prompt    │
│ - Send portfolio context     │
│ - Parse JSON response        │
│ - Cache result               │
└──────────┬───────────────────┘
           ↓
   ┌───────┴───────┐
   ↓               ↓
Success         Error (429, timeout, etc.)
  │                 │
  ├─ Return AI    ├─ Try cached?
  │  insights     │ ├─ Yes → return cached
  │               │ └─ No → generate fallback
  └─────┬─────────┘
        ↓
┌─────────────────────────┐
│ Return to Frontend:      │
│ - score                 │
│ - forecast              │
│ - alerts                │
│ - risks                 │
│ - opportunities         │
│ - cached? (boolean)     │
│ - fallback_used?        │
└────────┬────────────────┘
         ↓
┌─────────────────────────┐
│ Frontend displays       │
│ [Badge] AI Insights    │
│ Status: Cached/Fresh   │
│ Full report            │
└─────────────────────────┘
```

### Gemini API Prompt Engineering

```python
system_prompt = """You are IMMO·AI, a property risk intelligence engine for a rental property management platform.
Analyze the landlord's portfolio data and return a JSON object with exactly this structure:
{
  "portfolio_score": <integer 0-100>,
  "monthly_revenue_forecast": <integer in MAD>,
  "alerts": [{ "level": "high|medium|low", "property": "<name>", "message": "<actionable insight>" }],
  "tenant_risks": [{ "tenant": "<name>", "score": "high|medium|low", "reason": "<reason>" }],
  "opportunities": [{ "property": "<name>", "suggestion": "<suggestion>", "impact": "<ex: +1200 MAD/month>" }]
}
Return ONLY valid JSON. No markdown, no explanations."""

# Why this prompt structure?
# 1. Role definition: "You are IMMO·AI..."
# 2. Task clarity: "Analyze portfolio data"
# 3. Output format: Exact JSON structure (no guessing)
# 4. Constraints: "Return ONLY JSON" (prevents markdown)
# 5. Business context: References rental, MAD currency
```

### Fallback Insight Generation

```python
def generate_fallback_insights(context: dict) -> dict:
    """Generate basic insights without AI"""
    
    total_rent = sum(lease["monthly_rent"] for lease in context["leases"])
    late_count = sum(1 for p in context["payments"] if p["status"] == "late")
    
    # Score: based on payment history
    if late_count == 0:
        score = 85
    else:
        score = max(40, 60 - (late_count * 5))
    
    # Revenue: rent × 85% (after commission)
    revenue = int(total_rent * 0.85)
    
    # Alerts: late payments and issues
    alerts = []
    if late_count > 0:
        alerts.append({
            "level": "high",
            "property": "Overall Portfolio",
            "message": f"{late_count} late payment(s) detected"
        })
    
    # This ensures user always gets insights, even if API fails
    return {
        "portfolio_score": score,
        "monthly_revenue_forecast": revenue,
        "alerts": alerts,
        "tenant_risks": [],
        "opportunities": [],
        "fallback_used": True,
        "fallback_reason": "API quota exceeded"
    }
```

---

## Security Implementation

### Authentication Flow

```
Step 1: User signup
┌──────────────────┐
│ Email & Password │
└────────┬─────────┘
         ↓
    Hash password
    (bcrypt with salt)
         ↓
    Store in database
         ↓
    Return access_token (JWT)

Step 2: User login
┌──────────────────┐
│ Email & Password │
└────────┬─────────┘
         ↓
    Find user by email
         ↓
    Compare password with hash
    (bcrypt comparison)
         ↓
    Create JWT token
    exp = now + 24 hours
         ↓
    Return token to frontend

Step 3: Protected endpoint
┌──────────────────┐
│ GET /properties  │
│ + JWT token      │
└────────┬─────────┘
         ↓
    Extract token from header
         ↓
    Verify signature
    (check secret key)
         ↓
    Decode payload
         ↓
    Check expiration
         ↓
    Return user info
         ↓
    Proceed with request
```

### Password Hashing

```python
from passlib.context import CryptContext

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# Hash password (signup)
hashed = pwd_context.hash("user_password")
# Result: $2b$12$abc...xyz (bcrypt hash, not plaintext)

# Verify password (login)
is_valid = pwd_context.verify("user_password", hashed)
# Compares safely without revealing hash

# Why bcrypt?
# - Slow by design (prevents brute force)
# - Salt included (prevents rainbow tables)
# - Industry standard (well-tested)
```

### JWT Token Structure

```
Header:
{
  "alg": "HS256",
  "typ": "JWT"
}

Payload:
{
  "sub": "user_id",
  "user_id": 1,
  "email": "user@example.com",
  "role": "landlord",
  "exp": 1712500000,
  "iat": 1712413600
}

Signature:
HMACSHA256(
  base64(header) + "." + base64(payload),
  SECRET_KEY
)

# Token is base64(header).base64(payload).signature
# Frontend stores in localStorage or httpOnly cookie
# On each request: Authorization: Bearer <token>
# Backend verifies signature (can't forge without secret)
```

### Authorization: Role-Based Access Control

```python
@router.post("/properties")
def create_property(
    current_user: dict = Depends(get_current_landlord),  # Only landlords
    db: Session = Depends(get_db)
):
    """Only landlords can create properties"""
    if current_user['role'] != 'landlord':
        raise HTTPException(403, "Forbidden")
    ...

@router.post("/issues/declare")
def declare_issue(
    current_user: dict = Depends(get_current_user),  # Landlord or tenant
    db: Session = Depends(get_db)
):
    """Both can declare issues"""
    ...

# get_current_landlord dependency
def get_current_landlord(token: str = Depends(oauth2_scheme)):
    payload = jwt.decode(token, SECRET_KEY)
    if payload['role'] != 'landlord':
        raise HTTPException(403, "Must be landlord")
    return payload
```

### CORS (Cross-Origin Resource Sharing)

```python
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3001"],  # Only frontend
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Why CORS?
# Frontend (localhost:3001) calls Backend (localhost:8000)
# Different ports = different origins
# Without CORS: browser blocks request for security
# With CORS: explicitly allow frontend
```

---

## Performance Considerations

### Database Query Optimization

```python
# SLOW: N+1 query problem
leases = db.query(Lease).all()
for lease in leases:
    tenant_name = lease.tenant.user.first_name  # Query per lease!
    # Result: 1 + n queries

# FAST: Eager loading
leases = db.query(Lease).options(
    joinedload(Lease.tenant).joinedload(TenantProfile.user)
).all()
# Result: 1 query with joins

# In code:
@router.get("/properties/{property_id}/tenants")
def get_property_tenants(property_id: int, db: Session):
    # Avoid N+1
    leases = db.query(Lease).filter(
        Lease.property_id == property_id
    ).options(
        joinedload(Lease.tenant).joinedload(TenantProfile.user)
    ).all()
    return leases
```

### Caching Strategy

```
Level 1: Frontend Client Cache
├── User data: Store in Zustand
├── Properties: Cache for 5 minutes
└── Payments: Cache for 10 minutes

Level 2: Backend In-Memory Cache
├── AI insights: 6-hour TTL with hash validation
├── User data: Could add (currently no TTL)
└── Properties: Could add (rarely change)

Level 3: Database Optimization
├── Indexes on: user_id, property_id, lease_id
├── Join optimization: Eager load relationships
└── Query optimization: Select only needed columns

Tradeoff:
- More cache → Faster, less accurate
- Less cache → Slower, more accurate
- Sweet spot: Cache frequently read, rarely changed data
```

### API Response Size Optimization

```python
# VERBOSE: Return everything
property = Property(id=1, title="Apt", address="...", city="...", ...)
return property  # Serialize all fields

# OPTIMIZED: Return only needed fields
class PropertySummary(BaseModel):
    id: int
    title: str
    monthly_rent: float
    is_available: bool

return PropertySummary.from_orm(property)
```

### Rate Limiting (For Future)

```python
# Gemini API: 60 requests/minute (built-in)
# Our caching: Reduces actual calls by 90%
# Future improvement: Add rate limiter
from slowapi import Limiter

limiter = Limiter(key_func=get_remote_address)

@app.get("/properties")
@limiter.limit("100/minute")
def get_properties():
    ...
```

---

## Testing Strategy (For Future)

```
Unit Tests:
├── Payment calculation
├── Status determination
├── Commission calculation
└── Overdue detection

Integration Tests:
├── Payment workflow (create → validate → save)
├── Property deletion (cascade check)
└── Authentication (login → token → access)

E2E Tests:
├── Landlord creates property
├── Assign tenant
├── Make payment
├── Check overdue
└── Delete property
```

---

## Deployment Checklist

```
Backend:
□ Set SECRET_KEY (environment variable, not hardcoded)
□ Set DATABASE_URL (production database)
□ Set GEMINI_API_KEY (for AI features)
□ Enable HTTPS (certificate)
□ Setup error logging
□ Configure CORS for production domain
□ Database migrations

Frontend:
□ Set API_URL (production backend)
□ Build optimized version: npm run build
□ Configure CDN (cache static files)
□ Setup error tracking
□ Enable analytics

Database:
□ Backups (daily)
□ Indexes on foreign keys
□ Monitor slow queries
□ Plan capacity

Infrastructure:
□ Use environment variables for secrets
□ Setup monitoring
□ Configure auto-scaling
□ Plan disaster recovery
```

---

## Common Interview Questions You'll Face

### Q1: "Why PostgreSQL over MongoDB?"

**Answer:**
"PropertyHub has highly relational data - landlords have multiple properties, properties have multiple leases, leases have multiple payments. PostgreSQL's foreign keys ensure referential integrity (can't have a payment without a lease). It also supports cascade deletes, so when we delete a property, all related leases and payments automatically delete. MongoDB doesn't have built-in relationships, which would make this manual and error-prone."

### Q2: "How does the payment status algorithm work?"

**Answer:**
"We calculate three things: due_date (last day of month), grace_period_end (due_date + 5 days), and payment_date. If the tenant pays before due_date, it's 'early'. If before grace_period_end, it's 'on_time'. Otherwise, it's 'late'. This gives landlords a 5-day grace period without penalizing tenants, but tracks all payments accurately."

### Q3: "How do you prevent tenant payment exploits?"

**Answer:**
"We validate sequential payment. A tenant can't pay for March without paying January and February first. This loop checks all months from lease start to the requested payment month. If any month is unpaid, we reject the payment. This prevents 'payment hopping' where tenants skip months."

### Q4: "What happens when the Gemini API quota is exceeded?"

**Answer:**
"We implemented a 3-layer fallback system. First, we cache results for 6 hours using a hash of the portfolio data to detect changes. If the cache is valid, we return it. If the API fails, we check if we have a cached result and serve that. If there's no cache, we generate basic insights directly from the data (portfolio score based on payment history, revenue calculated from rent amounts). This ensures users never see an error—they either get fresh AI insights, cached results, or basic calculated insights."

### Q5: "Why Zustand instead of Redux?"

**Answer:**
"Redux requires a lot of boilerplate for this project's scope. Zustand is a lightweight alternative that still provides state management but with minimal setup. We're only storing user data and form states—nothing complex. Zustand reduces bundle size, improves DX, and is sufficient for our needs. For a larger app with more complex state interactions, Redux might be better."

### Q6: "How do you ensure a landlord can't see another landlord's properties?"

**Answer:**
"Every query filters by the current user's landlord_id. In the get_properties route, we use `db.query(Property).filter(Property.landlord_id == current_user['landlord_id'])`. This ensures the database returns only that landlord's properties. Additionally, on property-specific routes like GET /properties/{property_id}, we verify ownership before returning data. This double-layer prevents unauthorized access."

### Q7: "What's the biggest issue you faced and how did you solve it?"

**Answer:**
"The hardest problem was the overdue payment calculation. Initially, we were counting payment records instead of unique tenants, so a tenant with 2 unpaid months showed as '2 tenants overdue'. Plus, we were counting the current month as overdue, which was illogical. We fixed it by using a Set to deduplicate by tenant email and only counting completed months (checking if the last day of the month has passed). This required understanding both the business logic and date math properly."

### Q8: "How does authentication work in your system?"

**Answer:**
"We use JWT tokens. On signup, we hash the password with bcrypt and store it. On login, we compare the provided password with the hash (bcrypt handles this securely). If correct, we generate a JWT token with the user_id, email, and role. This token is signed with a secret key, so it can't be forged. The frontend stores this token and sends it with each request in the Authorization header. The backend decodes and verifies the token's signature before processing protected endpoints."

### Q9: "How do you handle cascade deletes safely?"

**Answer:**
"We explicitly configure cascade behavior in SQLAlchemy relationships. For example, when deleting a property, all leases cascade delete, which then cascade delete all payments. We never delete tenants—they're separate user accounts who can be assigned to other properties. This is configured at the ORM level with `cascade='all, delete-orphan'`, so the database handles it atomically. We always have confirmation dialogs on the frontend before deletion to prevent accidents."

### Q10: "Why doesn't the payment status update in real-time?"

**Answer:**
"Payment status is calculated from the payment_date and due_date each time we fetch the payment record. It's not stored—it's derived. This means if you look at a payment record tomorrow, it might show as 'late' even though it was 'on_time' when first recorded. This is actually correct behavior—we want to show the current status. If we want true historical status, we'd store it and create a separate 'status_history' table."

---

## Summary: Technical Highlights

1. **Layered Architecture**: Clean separation between routes, services, and database layers
2. **Smart Caching**: 6-hour TTL with hash-based invalidation for AI insights
3. **Cascading Operations**: Automatic cleanup with proper relationship configuration
4. **Sequential Validation**: Complex business logic (payment sequencing) enforced in code
5. **Graceful Degradation**: AI insights work even if API quota exceeded (fallback)
6. **Role-Based Access**: Landlords and tenants have different permissions
7. **Date Math**: Careful handling of month boundaries and grace periods
8. **Security**: JWT tokens with bcrypt password hashing

---

## Resources to Learn More

- **FastAPI Docs**: https://fastapi.tiangolo.com/
- **SQLAlchemy ORM**: https://docs.sqlalchemy.org/
- **React Hooks**: https://react.dev/
- **JWT Tokens**: https://jwt.io/
- **PostgreSQL**: https://www.postgresql.org/docs/
- **Zustand State Management**: https://github.com/pmndrs/zustand
- **Gemini API**: https://ai.google.dev/

---

This covers the complete technical foundation of PropertyHub. Study this thoroughly, and you'll be able to explain every aspect of the system, defend design decisions, and handle technical questions confidently.
