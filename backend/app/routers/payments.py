from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core import get_db, get_current_tenant, get_current_landlord, get_current_user
from app.schemas import PaymentCreate, PaymentResponse
from app.services.payment_service import PaymentService
from app.services.notification_service import NotificationService
from app.models import Lease, TenantProfile, Payment
from typing import List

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
