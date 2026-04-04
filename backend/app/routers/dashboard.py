from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.core import get_db, get_current_landlord, get_current_tenant
from app.schemas import LandlordDashboardStats, TenantDashboardStats
from app.models import (
    LandlordProfile, TenantProfile, Property, Lease, Payment, 
    IssueDeclaration, PropertyCheckup
)
from typing import List
from datetime import datetime, timedelta

router = APIRouter(prefix="/dashboard", tags=["dashboard"])

@router.get("/landlord", response_model=LandlordDashboardStats)
def get_landlord_dashboard(
    current_user: dict = Depends(get_current_landlord),
    db: Session = Depends(get_db)
):
    """Get landlord dashboard statistics"""
    
    # Get landlord profile
    landlord = db.query(LandlordProfile).filter(
        LandlordProfile.user_id == current_user["user_id"]
    ).first()
    
    if not landlord:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Landlord profile not found")
    
    # Count total properties
    total_properties = db.query(Property).filter(
        Property.landlord_id == landlord.id
    ).count()
    
    # Count total tenants
    total_tenants = db.query(Lease).join(Property).filter(
        Property.landlord_id == landlord.id,
        Lease.is_active == True
    ).count()
    
    # Calculate unpaid rents (payments past deadline that haven't been paid)
    current_date = datetime.utcnow()
    unpaid_rents = 0.0
    
    leases = db.query(Lease).join(Property).filter(
        Property.landlord_id == landlord.id,
        Lease.is_active == True
    ).all()
    
    for lease in leases:
        # Get the payment due day for this lease
        due_day = lease.payment_due_day or lease.start_date.day
        
        # Check all past months from lease start to last completed month
        lease_start = lease.start_date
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
            payment_exists = db.query(Payment).filter(
                Payment.lease_id == lease.id,
                Payment.month == month_str
            ).first()
            
            # If no payment found and due date has passed, it's unpaid
            if not payment_exists:
                unpaid_rents += lease.monthly_rent
            
            # Move to next month
            month += 1
            if month > 12:
                month = 1
                year += 1
    
    # Count open issues
    open_issues = db.query(IssueDeclaration).join(Property).filter(
        Property.landlord_id == landlord.id,
        IssueDeclaration.status == "open"
    ).count()
    
    # Calculate total collected and commissions
    all_payments = db.query(Payment).join(Lease).join(Property).filter(
        Property.landlord_id == landlord.id
    ).all()
    
    total_collected = sum(p.landlord_amount for p in all_payments)
    platform_commission = sum(p.commission_amount for p in all_payments)
    
    return LandlordDashboardStats(
        total_properties=total_properties,
        total_tenants=total_tenants,
        unpaid_rents=unpaid_rents,
        open_issues=open_issues,
        total_collected=total_collected,
        platform_commission=platform_commission
    )

@router.get("/tenant", response_model=TenantDashboardStats)
def get_tenant_dashboard(
    current_user: dict = Depends(get_current_tenant),
    db: Session = Depends(get_db)
):
    """Get tenant dashboard statistics"""
    
    # Get tenant profile
    tenant = db.query(TenantProfile).filter(
        TenantProfile.user_id == current_user["user_id"]
    ).first()
    
    if not tenant:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Tenant profile not found")
    
    # Get active leases
    active_leases = db.query(Lease).filter(
        Lease.tenant_id == tenant.id,
        Lease.is_active == True
    ).all()
    
    active_leases_count = len(active_leases)
    
    # Get upcoming payments
    current_month = datetime.utcnow().strftime("%Y-%m")
    next_month = (datetime.utcnow() + timedelta(days=30)).strftime("%Y-%m")
    
    upcoming_payments = []
    for lease in active_leases:
        property = lease.property
        upcoming_payments.append({
            "property_id": property.id,
            "property_title": property.title,
            "amount": lease.monthly_rent,
            "month": next_month,
            "lease_id": lease.id
        })
    
    # Check if checked property this month
    checked_this_month = db.query(PropertyCheckup).filter(
        PropertyCheckup.month == current_month
    ).count() > 0
    
    return TenantDashboardStats(
        active_leases=active_leases_count,
        upcoming_payments=upcoming_payments,
        declared_this_month=checked_this_month
    )

@router.get("/earnings")
def get_platform_earnings(
    current_user: dict = Depends(get_current_landlord),
    db: Session = Depends(get_db)
):
    """Get platform earnings (admin or for reporting)"""
    
    all_payments = db.query(Payment).all()
    total_commission = sum(p.commission_amount for p in all_payments)
    total_payments = len(all_payments)
    
    return {
        "total_commission": total_commission,
        "total_payments": total_payments,
        "average_commission_per_payment": total_commission / total_payments if total_payments > 0 else 0
    }
