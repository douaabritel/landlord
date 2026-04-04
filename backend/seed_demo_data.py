#!/usr/bin/env python
"""
Demo Data Script - Populate database with test data for hackathon demo
Run this after setting up the database

Usage:
    python seed_demo_data.py
"""

from datetime import datetime, timedelta
from sqlalchemy import text
from sqlalchemy.orm import Session
from app.core import SessionLocal, engine
from app.models import (
    Base, User, LandlordProfile, TenantProfile, Property, Lease,
    Payment, PropertyCheckup, IssueDeclaration, UserRole
)
from app.core.security import hash_password
from app.services.payment_service import PaymentService


def _reset_demo_tables(db: Session) -> None:
    """Clear app tables so seeding is idempotent (safe after reclone + existing DB)."""
    db.execute(
        text("TRUNCATE TABLE users RESTART IDENTITY CASCADE")
    )
    db.commit()


def seed_database():
    # Create all tables
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    
    try:
        print("🌱 Seeding demo data...")
        _reset_demo_tables(db)
        
        # Create landlords
        landlord_user = User(
            email="landlord@example.com",
            first_name="Ahmed",
            last_name="Hassan",
            phone_number="+212612345678",
            password_hash=hash_password("password123"),
            role=UserRole.LANDLORD,
            cin="AB123456"
        )
        db.add(landlord_user)
        db.flush()
        
        landlord_profile = LandlordProfile(user_id=landlord_user.id)
        db.add(landlord_profile)
        db.flush()
        
        # Create second landlord
        landlord_user2 = User(
            email="landlord2@example.com",
            first_name="Fatima",
            last_name="Bennani",
            phone_number="+212612345679",
            password_hash=hash_password("password123"),
            role=UserRole.LANDLORD,
            cin="CD789012"
        )
        db.add(landlord_user2)
        db.flush()
        
        landlord_profile2 = LandlordProfile(user_id=landlord_user2.id)
        db.add(landlord_profile2)
        db.flush()
        
        # Create tenants
        tenant_user = User(
            email="tenant@example.com",
            first_name="Mohammed",
            last_name="Alami",
            phone_number="+212712345678",
            password_hash=hash_password("password123"),
            role=UserRole.TENANT
        )
        db.add(tenant_user)
        db.flush()
        
        tenant_profile = TenantProfile(user_id=tenant_user.id)
        db.add(tenant_profile)
        db.flush()
        
        tenant_user2 = User(
            email="tenant2@example.com",
            first_name="Leila",
            last_name="Cherif",
            phone_number="+212712345679",
            password_hash=hash_password("password123"),
            role=UserRole.TENANT
        )
        db.add(tenant_user2)
        db.flush()
        
        tenant_profile2 = TenantProfile(user_id=tenant_user2.id)
        db.add(tenant_profile2)
        db.flush()
        
        # Create properties
        property1 = Property(
            landlord_id=landlord_profile.id,
            title="Cozy Apartment in Marrakech",
            description="Beautiful 2-bedroom apartment with WiFi and balcony",
            address="123 Main Street",
            city="Marrakech",
            postal_code="40000",
            bedrooms=2,
            bathrooms=1,
            monthly_rent=5000,
            is_available=True  # Will be calculated dynamically based on leases
        )
        db.add(property1)
        db.flush()
        
        property2 = Property(
            landlord_id=landlord_profile.id,
            title="Modern Village in Essaouira",
            description="Luxury 3-bedroom villa with pool",
            address="456 Beach Road",
            city="Essaouira",
            postal_code="44000",
            bedrooms=3,
            bathrooms=2,
            monthly_rent=8000,
            is_available=True  # Will be calculated dynamically based on leases
        )
        db.add(property2)
        db.flush()
        
        property3 = Property(
            landlord_id=landlord_profile2.id,
            title="Studio in Casablanca",
            description="Compact studio apartment near city center",
            address="789 Downtown Ave",
            city="Casablanca",
            postal_code="20000",
            bedrooms=1,
            bathrooms=1,
            monthly_rent=3500,
            is_available=True  # Will be calculated dynamically based on leases
        )
        db.add(property3)
        db.flush()
        
        # Create leases
        start_date = datetime(2026, 1, 1)
        end_date = datetime(2027, 1, 1)
        
        lease1 = Lease(
            property_id=property1.id,
            tenant_id=tenant_profile.id,
            start_date=start_date,
            end_date=end_date,
            monthly_rent=5000,
            payment_due_day=start_date.day,
            is_active=True
        )
        db.add(lease1)
        db.flush()
        
        lease2 = Lease(
            property_id=property3.id,
            tenant_id=tenant_profile2.id,
            start_date=start_date,
            end_date=end_date,
            monthly_rent=3500,
            payment_due_day=start_date.day,
            is_active=True
        )
        db.add(lease2)
        db.flush()
        
        # property2 (Essaouira) intentionally has NO lease
        # It will automatically show as available via the has_active_lease computed property
        
        # Create property checkups
        current_month = datetime.utcnow().strftime("%Y-%m")
        last_month = (datetime.utcnow() - timedelta(days=30)).strftime("%Y-%m")
        
        checkup1 = PropertyCheckup(
            property_id=property1.id,
            lease_id=lease1.id,
            month=current_month,
            is_clean=True,
            is_undamaged=True,
            no_damage=True,
            notes="Apartment is in excellent condition",
            acknowledgement=True
        )
        db.add(checkup1)
        db.flush()
        
        checkup2 = PropertyCheckup(
            property_id=property3.id,
            lease_id=lease2.id,
            month=current_month,
            is_clean=True,
            is_undamaged=True,
            no_damage=True,
            notes="Studio is well-maintained",
            acknowledgement=True
        )
        db.add(checkup2)
        db.flush()
        
        # Create payments for multiple months
        # January 2026 - LATE payment (paid 15+ days after month end)
        jan_payment_date = datetime(2026, 2, 20)
        payment_jan = Payment(
            lease_id=lease1.id,
            amount=5000,
            commission_amount=750,  # 15%
            landlord_amount=4250,   # 85%
            month="2026-01",
            status="completed",
            payment_date=jan_payment_date,
            payment_status=PaymentService.calculate_payment_status(jan_payment_date, "2026-01", lease1)
        )
        db.add(payment_jan)
        db.flush()
        
        # February 2026 - LATE payment (paid in early March)
        feb_payment_date = datetime(2026, 3, 2)
        payment_feb = Payment(
            lease_id=lease1.id,
            amount=5000,
            commission_amount=750,  # 15%
            landlord_amount=4250,   # 85%
            month="2026-02",
            status="completed",
            payment_date=feb_payment_date,
            payment_status=PaymentService.calculate_payment_status(feb_payment_date, "2026-02", lease1)
        )
        db.add(payment_feb)
        db.flush()
        
        # March 2026 - EARLY payment (paid early in the month)
        mar_payment_date = datetime(2026, 3, 5)
        payment_mar = Payment(
            lease_id=lease1.id,
            amount=5000,
            commission_amount=750,  # 15%
            landlord_amount=4250,   # 85%
            month="2026-03",
            status="completed",
            payment_date=mar_payment_date,
            payment_status=PaymentService.calculate_payment_status(mar_payment_date, "2026-03", lease1)
        )
        db.add(payment_mar)
        db.flush()
        
        # April 2026 - Payment made on time (before due date)
        apr_payment_date = datetime(2026, 4, 1)
        payment_apr = Payment(
            lease_id=lease1.id,
            amount=5000,
            commission_amount=750,  # 15%
            landlord_amount=4250,   # 85%
            month="2026-04",
            status="completed",
            payment_date=apr_payment_date,
            payment_status=PaymentService.calculate_payment_status(apr_payment_date, "2026-04", lease1)
        )
        db.add(payment_apr)
        db.flush()
        
        # Second tenant - Started in January and has paid through March
        # January payment
        jan_payment_date2 = datetime(2026, 1, 15)
        payment_lease2_jan = Payment(
            lease_id=lease2.id,
            amount=3500,
            commission_amount=525,  # 15%
            landlord_amount=2975,   # 85%
            month="2026-01",
            status="completed",
            payment_date=jan_payment_date2,
            payment_status=PaymentService.calculate_payment_status(jan_payment_date2, "2026-01", lease2)
        )
        db.add(payment_lease2_jan)
        db.flush()
        
        # February payment
        feb_payment_date2 = datetime(2026, 2, 10)
        payment_lease2_feb = Payment(
            lease_id=lease2.id,
            amount=3500,
            commission_amount=525,  # 15%
            landlord_amount=2975,   # 85%
            month="2026-02",
            status="completed",
            payment_date=feb_payment_date2,
            payment_status=PaymentService.calculate_payment_status(feb_payment_date2, "2026-02", lease2)
        )
        db.add(payment_lease2_feb)
        db.flush()
        
        # March payment
        mar_payment_date2 = datetime(2026, 3, 15)
        payment_lease2_mar = Payment(
            lease_id=lease2.id,
            amount=3500,
            commission_amount=525,  # 15%
            landlord_amount=2975,   # 85%
            month="2026-03",
            status="completed",
            payment_date=mar_payment_date2,
            payment_status=PaymentService.calculate_payment_status(mar_payment_date2, "2026-03", lease2)
        )
        db.add(payment_lease2_mar)
        db.flush()
        
        # April payment for second tenant
        apr_payment_date2 = datetime(2026, 4, 2)
        payment_lease2_apr = Payment(
            lease_id=lease2.id,
            amount=3500,
            commission_amount=525,  # 15%
            landlord_amount=2975,   # 85%
            month="2026-04",
            status="completed",
            payment_date=apr_payment_date2,
            payment_status=PaymentService.calculate_payment_status(apr_payment_date2, "2026-04", lease2)
        )
        db.add(payment_lease2_apr)
        db.flush()
        

        # Create issues
        issue1 = IssueDeclaration(
            property_id=property1.id,
            lease_id=lease1.id,
            category="plumbing",
            title="Leaking Faucet",
            description="The bathroom faucet is leaking constantly",
            urgency="high",
            status="open"
        )
        db.add(issue1)
        db.flush()
        
        issue2 = IssueDeclaration(
            property_id=property3.id,
            lease_id=lease2.id,
            category="electrical",
            title="Light Bulb Out",
            description="The bedroom light bulb needs replacement",
            urgency="low",
            status="resolved"
        )
        db.add(issue2)
        db.flush()
        
        db.commit()
        
        print("✅ Demo data seeded successfully!")
        print("\n📝 Test Accounts:")
        print("─" * 50)
        print("Landlord 1:")
        print("  Email: landlord@example.com")
        print("  Password: password123")
        print("\nLandlord 2:")
        print("  Email: landlord2@example.com")
        print("  Password: password123")
        print("\nTenant 1:")
        print("  Email: tenant@example.com")
        print("  Password: password123")
        print("\nTenant 2:")
        print("  Email: tenant2@example.com")
        print("  Password: password123")
        print("─" * 50)
        
        print("\n📊 Sample Data Created:")
        print("  - 2 Landlords")
        print("  - 2 Tenants")
        print("  - 3 Properties (1 available, 2 occupied)")
        print("  - 2 Active Leases")
        print("  - 2 Property Checkups")
        print("  - 4 Payments ($5000 + $5000 + $5000 + $3500)")
        print("  - 2 Issues (1 open, 1 resolved)")
        print("💰 Platform Commission Earned:")
        print("  - From payment 1 (Jan): $750 (15% of $5000)")
        print("  - From payment 2 (Feb): $750 (15% of $5000)")
        print("  - From payment 3 (Mar): $750 (15% of $5000)")
        print("  - From payment 4 (Apr): $525 (15% of $3500)")
        print("  - Total: $2775")
        
    except Exception as e:
        db.rollback()
        print(f"❌ Error seeding data: {e}")
        raise
    finally:
        db.close()

if __name__ == "__main__":
    seed_database()
