from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core import get_db, get_current_tenant, get_current_landlord, get_current_user
from app.schemas import PaymentCreate, PaymentResponse
from app.services.payment_service import PaymentService
from app.services.notification_service import NotificationService
from app.models import Lease, TenantProfile, Payment, LandlordProfile, Property
from typing import List
from datetime import datetime, timedelta

router = APIRouter(prefix="/payments", tags=["payments"])

@router.post("/", response_model=PaymentResponse)
def process_payment(
    payment_data: PaymentCreate,
    current_user: dict = Depends(get_current_tenant),
    db: Session = Depends(get_db)
):
    """Process a rent payment (requires declaration)"""
    
    # Verify tenant owns this lease
    lease = db.query(Lease).filter(Lease.id == payment_data.lease_id).first()
    if not lease:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lease not found")
    
    tenant_profile = db.query(TenantProfile).filter(
        TenantProfile.user_id == current_user["user_id"]
    ).first()
    if not tenant_profile or lease.tenant_id != tenant_profile.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized")
    
    # Process payment (this will check for declaration)
    payment = PaymentService.process_payment(
        db,
        payment_data.lease_id,
        payment_data.amount,
        payment_data.month
    )
    
    # Send notifications
    NotificationService.send_payment_success(
        db,
        current_user["user_id"],
        payment_data.amount,
        lease.property.title
    )
    
    # Notify landlord
    landlord_user_id = lease.property.landlord.user_id
    NotificationService.create_notification(
        db,
        landlord_user_id,
        "Rent Payment Received",
        f"Rent payment of ${payment_data.amount} received for {lease.property.title}",
        "payment_received",
        payment.id
    )
    
    return payment

@router.get("/{lease_id}", response_model=List[PaymentResponse])
def get_lease_payments(
    lease_id: int,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get payment history for a lease"""
    payments = PaymentService.get_payment_history(db, lease_id)
    return payments

@router.get("/check-declaration/{lease_id}/{month}")
def check_declaration(
    lease_id: int,
    month: str,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Check if monthly declaration exists"""
    exists = PaymentService.check_declaration_exists(db, lease_id, month)
    return {"declaration_exists": exists}

@router.get("/landlord/history", response_model=List[dict])
def get_landlord_payment_history(
    current_user: dict = Depends(get_current_landlord),
    db: Session = Depends(get_db)
):
    """Get all payment history for landlord's properties"""
    landlord = db.query(LandlordProfile).filter(
        LandlordProfile.user_id == current_user["user_id"]
    ).first()
    
    if not landlord:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Landlord profile not found")
    
    # Get all properties for this landlord
    properties = db.query(Property).filter(Property.landlord_id == landlord.id).all()
    property_ids = [p.id for p in properties]
    
    # Get all leases for these properties
    leases = db.query(Lease).filter(Lease.property_id.in_(property_ids)).all()
    lease_ids = [l.id for l in leases]
    
    if not lease_ids:
        return []
    
    # Get all payments for these leases, ordered by date descending
    payments = db.query(Payment).filter(
        Payment.lease_id.in_(lease_ids)
    ).order_by(Payment.payment_date.desc()).all()
    
    result = []
    for payment in payments:
        lease = next((l for l in leases if l.id == payment.lease_id), None)
        tenant = db.query(TenantProfile).filter(TenantProfile.id == lease.tenant_id).first()
        prop = next((p for p in properties if p.id == lease.property_id), None)
        
        result.append({
            "payment_id": payment.id,
            "lease_id": payment.lease_id,
            "property_id": prop.id,
            "property_title": prop.title,
            "tenant_name": f"{tenant.user.first_name} {tenant.user.last_name}",
            "tenant_email": tenant.user.email,
            "amount": payment.amount,
            "commission_amount": payment.commission_amount,
            "landlord_amount": payment.landlord_amount,
            "month": payment.month,
            "payment_date": payment.payment_date,
            "status": payment.status,
            "payment_status": payment.payment_status
        })
    
    return result


@router.get("/landlord/overdue", response_model=List[dict])
def get_landlord_overdue_payments(
    current_user: dict = Depends(get_current_landlord),
    db: Session = Depends(get_db)
):
    """Get all overdue (unpaid) payments for landlord's properties"""
    landlord = db.query(LandlordProfile).filter(
        LandlordProfile.user_id == current_user["user_id"]
    ).first()
    
    if not landlord:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Landlord profile not found")
    
    # Get all properties for this landlord
    properties = db.query(Property).filter(Property.landlord_id == landlord.id).all()
    property_ids = [p.id for p in properties]
    
    # Get all leases for these properties
    leases = db.query(Lease).filter(Lease.property_id.in_(property_ids)).all()
    lease_ids = [l.id for l in leases]
    
    if not lease_ids:
        return []
    
    # Get current date and calculate end of previous month (payments due by end of month)
    current_date = datetime.utcnow()
    
    # Only consider months that have ENDED (not current month)
    if current_date.day == 1:
        # If it's the 1st, the previous month just ended
        end_of_previous_month = current_date - timedelta(days=1)
    else:
        # Otherwise, go to the last day of previous month
        end_of_previous_month = datetime(current_date.year, current_date.month, 1) - timedelta(days=1)
    
    # Get all payments that are overdue (not paid, month is in past)
    overdue_payments = []
    
    for lease in leases:
        # Get the payment due day for this lease
        due_day = lease.payment_due_day or lease.start_date.day
        
        # For each month from lease start to last completed month, check if payment exists
        lease_start = lease.start_date
        
        # Generate all months from lease start to last completed month
        year, month = lease_start.year, lease_start.month
        while True:
            month_str = f"{year:04d}-{month:02d}"
            
            # Calculate the due date for this month (based on payment_due_day)
            try:
                due_date = datetime(year, month, due_day)
            except ValueError:
                # If due_day doesn't exist in this month (e.g., Feb 30), use last day of month
                if month == 12:
                    due_date = datetime(year + 1, 1, 1) - timedelta(days=1)
                else:
                    due_date = datetime(year, month + 1, 1) - timedelta(days=1)
            
            # Stop if the due date hasn't passed yet (set to end of day for comparison)
            due_date_eod = due_date.replace(hour=23, minute=59, second=59)
            if due_date_eod >= current_date:
                break
            
            # Check if payment exists for this month
            payment = db.query(Payment).filter(
                Payment.lease_id == lease.id,
                Payment.month == month_str
            ).first()
            
            # If no payment found and due date has passed, it's overdue
            if not payment:
                tenant = db.query(TenantProfile).filter(TenantProfile.id == lease.tenant_id).first()
                prop = next((p for p in properties if p.id == lease.property_id), None)
                
                days_overdue = (current_date - due_date).days
                
                overdue_payments.append({
                    "lease_id": lease.id,
                    "property_id": prop.id,
                    "property_title": prop.title,
                    "tenant_name": f"{tenant.user.first_name} {tenant.user.last_name}",
                    "tenant_email": tenant.user.email,
                    "amount": lease.monthly_rent,
                    "month": month_str,
                    "due_date": due_date.isoformat(),
                    "days_overdue": max(0, days_overdue)
                })
            
            # Move to next month
            month += 1
            if month > 12:
                month = 1
                year += 1
    
    # Sort by days overdue (most overdue first)
    overdue_payments.sort(key=lambda x: x['days_overdue'], reverse=True)
    
    return overdue_payments
