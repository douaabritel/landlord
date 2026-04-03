# API Documentation

## Authentication

All endpoints (except `/auth/signup` and `/auth/login`) require JWT authentication.

### Header Format

```
Authorization: Bearer <token>
```

---

## Base URL

```
http://localhost:8000  # Local development
https://api.yourdomain.com  # Production
```

---

## Error Response Format

```json
{
  "detail": "Error message"
}
```

---

## Endpoints

### Authentication

#### Sign Up

```
POST /auth/signup
Content-Type: application/json

{
  "first_name": "John",
  "last_name": "Doe",
  "email": "john@example.com",
  "phone_number": "+212612345678",
  "password": "SecurePassword123!",
  "role": "landlord",  // or "tenant"
  "cin": "AB123456"  // Optional for landlords
}

RESPONSE: 200 OK
{
  "access_token": null,
  "user_id": 1,
  "role": "landlord",
  "message": "User created successfully, please login"
}
```

#### Login

```
POST /auth/login
Content-Type: application/json

{
  "email": "john@example.com",
  "password": "SecurePassword123!"
}

RESPONSE: 200 OK
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "token_type": "bearer",
  "user_id": 1,
  "role": "landlord",
  "expires_in": 86400
}
```

---

### Properties

#### Create Property

```
POST /properties/
Authorization: Bearer <token>
Content-Type: application/json

{
  "title": "Cozy Apartment in Marrakech",
  "description": "Beautiful 2-bedroom apartment with WiFi",
  "address": "123 Main Street",
  "city": "Marrakech",
  "postal_code": "40000",
  "bedrooms": 2,
  "bathrooms": 1,
  "monthly_rent": 5000
}

RESPONSE: 201 Created
{
  "id": 1,
  "landlord_id": 1,
  "title": "Cozy Apartment in Marrakech",
  "address": "123 Main Street",
  "city": "Marrakech",
  "postal_code": "40000",
  "bedrooms": 2,
  "bathrooms": 1,
  "monthly_rent": 5000,
  "is_available": true,
  "created_at": "2026-04-03T10:00:00",
  "updated_at": "2026-04-03T10:00:00"
}
```

#### Get All Properties (Landlord)

```
GET /properties/
Authorization: Bearer <token>

RESPONSE: 200 OK
[
  {
    "id": 1,
    "landlord_id": 1,
    "title": "Cozy Apartment in Marrakech",
    ...
  }
]
```

#### Get Property Details

```
GET /properties/{property_id}
Authorization: Bearer <token>

RESPONSE: 200 OK
{
  "id": 1,
  "landlord_id": 1,
  "title": "Cozy Apartment in Marrakech",
  ...
}
```

#### Update Property

```
PUT /properties/{property_id}
Authorization: Bearer <token>
Content-Type: application/json

{
  "title": "Updated Title",
  "monthly_rent": 5500
}

RESPONSE: 200 OK
{...updated property}
```

#### Delete Property

```
DELETE /properties/{property_id}
Authorization: Bearer <token>

RESPONSE: 200 OK
{
  "message": "Property deleted successfully"
}
```

#### Assign Tenant to Property

```
POST /properties/{property_id}/assign-tenant
Authorization: Bearer <token>
Content-Type: application/json

{
  "tenant_id": 2,
  "monthly_rent": 5000,
  "start_date": "2026-04-01T00:00:00",
  "end_date": "2027-04-01T00:00:00"
}

RESPONSE: 201 Created
{
  "id": 1,
  "property_id": 1,
  "tenant_id": 2,
  "start_date": "2026-04-01T00:00:00",
  "end_date": "2027-04-01T00:00:00",
  "monthly_rent": 5000,
  "is_active": true,
  "created_at": "2026-04-03T10:00:00"
}
```

#### Get Property Tenants

```
GET /properties/{property_id}/tenants
Authorization: Bearer <token>

RESPONSE: 200 OK
[
  {
    "id": 1,
    "property_id": 1,
    "tenant_id": 2,
    "monthly_rent": 5000,
    "is_active": true,
    ...
  }
]
```

---

### Payments

#### Process Payment

```
POST /payments/
Authorization: Bearer <token>
Content-Type: application/json

{
  "lease_id": 1,
  "amount": 5000,
  "month": "2026-04"
}

RESPONSE: 200 OK
{
  "id": 1,
  "lease_id": 1,
  "amount": 5000,
  "commission_amount": 750,  // 15% of 5000
  "landlord_amount": 4250,   // 85% of 5000
  "payment_date": "2026-04-03T10:00:00",
  "month": "2026-04",
  "status": "completed",
  "stripe_payment_id": null
}
```

**NOTE**: This endpoint:

- Requires monthly declaration for the given month
- Automatically calculates commission based on `COMMISSION_RATE`
- Returns error if declaration is missing

#### Get Payment History

```
GET /payments/{lease_id}
Authorization: Bearer <token>

RESPONSE: 200 OK
[
  {
    "id": 1,
    "lease_id": 1,
    "amount": 5000,
    "commission_amount": 750,
    "landlord_amount": 4250,
    ...
  }
]
```

#### Check Declaration Status

```
GET /payments/check-declaration/{lease_id}/{month}
Authorization: Bearer <token>

RESPONSE: 200 OK
{
  "declaration_exists": true
}
```

---

### Monthly Declarations

#### Submit Monthly Declaration

```
POST /declarations/monthly
Authorization: Bearer <token>
Content-Type: application/json

{
  "property_id": 1,
  "lease_id": 1,
  "month": "2026-04",
  "is_clean": true,
  "is_undamaged": true,
  "no_damage": true,
  "notes": "Apartment is in good condition",
  "acknowledgement": true
}

RESPONSE: 201 Created
{
  "id": 1,
  "property_id": 1,
  "lease_id": 1,
  "month": "2026-04",
  "is_clean": true,
  "is_undamaged": true,
  "no_damage": true,
  "notes": "Apartment is in good condition",
  "acknowledgement": true,
  "declared_at": "2026-04-03T10:00:00"
}
```

**IMPORTANT**:

- This MUST be completed before submitting payment
- Only one declaration per month per lease
- All boolean fields must be true to be eligible for payment

#### Get Lease Declarations

```
GET /declarations/monthly/{lease_id}
Authorization: Bearer <token>

RESPONSE: 200 OK
[
  {
    "id": 1,
    "property_id": 1,
    "lease_id": 1,
    "month": "2026-04",
    ...
  }
]
```

#### Get Specific Month Declaration

```
GET /declarations/monthly/{lease_id}/{month}
Authorization: Bearer <token>

RESPONSE: 200 OK
{
  "id": 1,
  "property_id": 1,
  "lease_id": 1,
  "month": "2026-04",
  ...
}
```

---

### Issues

#### Submit Issue

```
POST /issues/
Authorization: Bearer <token>
Content-Type: application/json

{
  "property_id": 1,
  "lease_id": 1,
  "category": "plumbing",
  "title": "Leaking Faucet",
  "description": "The kitchen faucet is leaking water",
  "urgency": "high",
  "image_url": "https://example.com/image.jpg"
}

RESPONSE: 201 Created
{
  "id": 1,
  "property_id": 1,
  "lease_id": 1,
  "category": "plumbing",
  "title": "Leaking Faucet",
  "description": "The kitchen faucet is leaking water",
  "urgency": "high",
  "status": "open",
  "image_url": "https://example.com/image.jpg",
  "declared_at": "2026-04-03T10:00:00"
}
```

#### Get Property Issues

```
GET /issues/property/{property_id}
Authorization: Bearer <token>

RESPONSE: 200 OK
[
  {
    "id": 1,
    "property_id": 1,
    "category": "plumbing",
    ...
  }
]
```

#### Get Issue Details

```
GET /issues/{issue_id}
Authorization: Bearer <token>

RESPONSE: 200 OK
{
  "id": 1,
  "property_id": 1,
  "category": "plumbing",
  ...
}
```

#### Update Issue Status

```
PUT /issues/{issue_id}
Authorization: Bearer <token>
Content-Type: application/json

{
  "status": "in_progress"
}

RESPONSE: 200 OK
{...updated issue}
```

---

### Notifications

#### Get Notifications

```
GET /notifications/?limit=50
Authorization: Bearer <token>

RESPONSE: 200 OK
[
  {
    "id": 1,
    "user_id": 1,
    "title": "Rent Payment Received",
    "message": "Rent payment of $5000 received for Cozy Apartment",
    "notification_type": "payment_received",
    "is_read": false,
    "related_id": 1,
    "created_at": "2026-04-03T10:00:00"
  }
]
```

#### Mark Notification as Read

```
PUT /notifications/{notification_id}/read
Authorization: Bearer <token>

RESPONSE: 200 OK
{...notification with is_read: true}
```

#### Get Unread Count

```
GET /notifications/unread/count
Authorization: Bearer <token>

RESPONSE: 200 OK
{
  "unread_count": 3
}
```

---

### Dashboard

#### Landlord Dashboard

```
GET /dashboard/landlord
Authorization: Bearer <token>

RESPONSE: 200 OK
{
  "total_properties": 5,
  "total_tenants": 8,
  "unpaid_rents": 10000,
  "open_issues": 3,
  "total_collected": 50000,
  "platform_commission": 7500
}
```

#### Tenant Dashboard

```
GET /dashboard/tenant
Authorization: Bearer <token>

RESPONSE: 200 OK
{
  "active_leases": 2,
  "upcoming_payments": [
    {
      "property_title": "Cozy Apartment",
      "amount": 5000,
      "month": "2026-05",
      "lease_id": 1
    }
  ],
  "declared_this_month": true
}
```

#### Platform Earnings

```
GET /dashboard/earnings
Authorization: Bearer <token>

RESPONSE: 200 OK
{
  "total_commission": 7500,
  "total_payments": 10,
  "average_commission_per_payment": 750
}
```

---

## Status Codes

- `200 OK` - Success
- `201 Created` - Resource created
- `400 Bad Request` - Invalid input
- `401 Unauthorized` - Missing or invalid token
- `403 Forbidden` - Access denied
- `404 Not Found` - Resource not found
- `500 Internal Server Error` - Server error

---

## Rate Limiting

- Not currently implemented
- Recommended for production: implement rate limiting via middleware

---

## Pagination

- Currently: limit parameter on notifications endpoint
- Recommended for production: implement limit/offset pagination on list endpoints
