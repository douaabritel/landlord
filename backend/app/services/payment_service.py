from sqlalchemy.orm import Session
from app.models import Payment, Commission, Lease, PropertyCheckup
from app.core.config import settings
from datetime import datetime, timedelta
from fastapi import HTTPException, status

class PaymentService:
    @staticmethod
    def check_declaration_exists(db: Session, lease_id: int, month: str) -> bool:
        """Check if property checkup exists for the given month"""
        checkup = db.query(PropertyCheckup).filter(
            PropertyCheckup.lease_id == lease_id,
            PropertyCheckup.month == month
        ).first()
        return checkup is not None
    
    @staticmethod
    def calculate_payment_status(payment_date: datetime, month: str, lease) -> str:
        """
        Calculate if payment is early, on_time, or late
        Payment due date is based on the tenant's lease start day (anniversary day each month)
        """
        # Get the day from lease start_date
        due_day = lease.payment_due_day or lease.start_date.day
        
        # Parse month to get the due date
        year, month_num = map(int, month.split('-'))
        
        # Try to create a date with the due_day in the target month
        try:
            due_date = datetime(year, month_num, due_day)
        except ValueError:
            # If due_day doesn't exist in this month (e.g., Feb 30), use last day of month
            if month_num == 12:
                due_date = datetime(year + 1, 1, 1) - timedelta(days=1)
            else:
                due_date = datetime(year, month_num + 1, 1) - timedelta(days=1)
        
        # Set due date to end of day
        due_date = due_date.replace(hour=23, minute=59, second=59)
        
        if payment_date < due_date:
            return "early"  # Paid before due date
        elif payment_date <= due_date + timedelta(days=5):
            return "on_time"  # Paid on or up to 5 days after due date
        else:
            return "late"  # Paid more than 5 days after due date
    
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
                detail="Property checkup must be completed before payment"
            )
        
        # Check for unpaid previous months (enforce sequential payment)
        year, month_num = map(int, month.split('-'))
        current_month = datetime.utcnow()
        
        # Iterate backwards through months from the current payment month
        check_year, check_month = year, month_num
        while True:
            # Stop if we've gone before the lease start date
            if datetime(check_year, check_month, 1) < lease.start_date:
                break
            
            # Skip checking the current month being paid
            if check_year == year and check_month == month_num:
                check_month -= 1
                if check_month == 0:
                    check_month = 12
                    check_year -= 1
                continue
            
            # Stop checking months that haven't ended yet
            if check_month == 12:
                month_end = datetime(check_year + 1, 1, 1) - timedelta(days=1)
            else:
                month_end = datetime(check_year, check_month + 1, 1) - timedelta(days=1)
            
            if month_end >= current_month:
                break
            
            check_month_str = f"{check_year:04d}-{check_month:02d}"
            
            # Check if payment exists for this past month
            past_payment = db.query(Payment).filter(
                Payment.lease_id == lease_id,
                Payment.month == check_month_str
            ).first()
            
            if not past_payment:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Cannot pay for {month} while {check_month_str} is still unpaid. Please pay outstanding months in order."
                )
            
            # Move to previous month
            check_month -= 1
            if check_month == 0:
                check_month = 12
                check_year -= 1
        
        # Calculate commission
        commission_amount = amount * settings.COMMISSION_RATE
        landlord_amount = amount - commission_amount
        
        # Determine payment status (early, on_time, late) based on when payment is being made
        now = datetime.utcnow()
        payment_status = PaymentService.calculate_payment_status(now, month, lease)
        
        # Create payment record
        payment = Payment(
            lease_id=lease_id,
            amount=amount,
            commission_amount=commission_amount,
            landlord_amount=landlord_amount,
            month=month,
            status="completed",
            payment_status=payment_status,
            payment_date=now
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
