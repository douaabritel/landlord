from sqlalchemy.orm import Session
from app.models import Payment, Commission, Lease, MonthlyDeclaration
from app.core.config import settings
from datetime import datetime
from fastapi import HTTPException, status

class PaymentService:
    @staticmethod
    def check_declaration_exists(db: Session, lease_id: int, month: str) -> bool:
        """Check if monthly declaration exists for the given month"""
        declaration = db.query(MonthlyDeclaration).filter(
            MonthlyDeclaration.lease_id == lease_id,
            MonthlyDeclaration.month == month
        ).first()
        return declaration is not None
    
    @staticmethod
    def process_payment(db: Session, lease_id: int, amount: float, month: str):
        """Process payment and calculate commission"""
        # Verify lease exists
        lease = db.query(Lease).filter(Lease.id == lease_id).first()
        if not lease:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Lease not found"
            )
        
        # Check if declaration exists
        declaration_exists = PaymentService.check_declaration_exists(db, lease_id, month)
        if not declaration_exists:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Monthly declaration must be completed before payment"
            )
        
        # Calculate commission
        commission_amount = amount * settings.COMMISSION_RATE
        landlord_amount = amount - commission_amount
        
        # Create payment record
        payment = Payment(
            lease_id=lease_id,
            amount=amount,
            commission_amount=commission_amount,
            landlord_amount=landlord_amount,
            month=month,
            status="completed",
            payment_date=datetime.utcnow()
        )
        db.add(payment)
        db.flush()
        
        # Create commission record
        commission = Commission(
            payment_id=payment.id,
            amount=commission_amount,
            rate=settings.COMMISSION_RATE,
            status="pending"
        )
        db.add(commission)
        db.commit()
        db.refresh(payment)
        
        return payment
    
    @staticmethod
    def get_payment_history(db: Session, lease_id: int):
        """Get all payments for a lease"""
        return db.query(Payment).filter(Payment.lease_id == lease_id).all()
    
    @staticmethod
    def calculate_landlord_earnings(db: Session, landlord_id: int):
        """Calculate total earnings for a landlord"""
        payments = db.query(Payment).join(Lease).join(
            Payment.lease.property
        ).filter(
            # This needs proper relationship filtering
        ).all()
        return sum(p.landlord_amount for p in payments)
