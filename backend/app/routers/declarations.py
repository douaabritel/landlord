from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core import get_db, get_current_tenant, get_current_landlord, get_current_user
from app.schemas import PropertyCheckupCreate, PropertyCheckupResponse
from app.models import PropertyCheckup, Lease, TenantProfile, LandlordProfile, Property
from app.services.notification_service import NotificationService
from typing import List

router = APIRouter(prefix="/checkups", tags=["checkups"])

@router.post("/property", response_model=PropertyCheckupResponse)
def submit_property_checkup(
    checkup_data: PropertyCheckupCreate,
    current_user: dict = Depends(get_current_tenant),
    db: Session = Depends(get_db)
):
    """Submit a property checkup (mandatory before payment)"""
    
    # Verify tenant owns this lease
    lease = db.query(Lease).filter(Lease.id == checkup_data.lease_id).first()
    if not lease:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lease not found")
    
    tenant_profile = db.query(TenantProfile).filter(
        TenantProfile.user_id == current_user["user_id"]
    ).first()
    if not tenant_profile or lease.tenant_id != tenant_profile.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized")
    
    # Check if already checked for this month
    existing = db.query(PropertyCheckup).filter(
        PropertyCheckup.lease_id == checkup_data.lease_id,
        PropertyCheckup.month == checkup_data.month
    ).first()
    
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Property checkup already submitted for this month"
        )
    
    # Create checkup
    checkup = PropertyCheckup(
        **checkup_data.model_dump()
    )
    db.add(checkup)
    db.commit()
    db.refresh(checkup)
    
    # Send notification to landlord
    landlord_user_id = lease.property.landlord.user_id
    NotificationService.create_notification(
        db,
        landlord_user_id,
        "Property Checkup Submitted",
        f"Tenant submitted property checkup for {lease.property.title} ({checkup_data.month})",
        "property_checkup_submitted",
        checkup.id
    )
    
    return checkup

@router.get("/property/{lease_id}/{month}", response_model=PropertyCheckupResponse)
def get_property_checkup(
    lease_id: int,
    month: str,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get property checkup for a specific month"""
    checkup = db.query(PropertyCheckup).filter(
        PropertyCheckup.lease_id == lease_id,
        PropertyCheckup.month == month
    ).first()
    
    if not checkup:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Checkup not found")
    
    return checkup

@router.get("/property/history/{lease_id}", response_model=List[PropertyCheckupResponse])
def get_checkup_history(
    lease_id: int,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get all property checkups for a lease"""
    checkups = db.query(PropertyCheckup).filter(
        PropertyCheckup.lease_id == lease_id
    ).all()
    return checkups

@router.get("/landlord/properties", response_model=List[dict])
def get_landlord_property_checkups(
    current_user: dict = Depends(get_current_landlord),
    db: Session = Depends(get_db)
):
    """Get all property checkups for landlord's properties"""
    landlord = db.query(LandlordProfile).filter(
        LandlordProfile.user_id == current_user["user_id"]
    ).first()
    
    if not landlord:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Landlord profile not found")
    
    properties = db.query(Property).filter(Property.landlord_id == landlord.id).all()
    
    result = []
    for prop in properties:
        checkups = db.query(PropertyCheckup).filter(
            PropertyCheckup.property_id == prop.id
        ).order_by(PropertyCheckup.checked_at.desc()).all()
        
        for checkup in checkups:
            lease = db.query(Lease).filter(Lease.id == checkup.lease_id).first()
            tenant = db.query(TenantProfile).filter(TenantProfile.id == lease.tenant_id).first()
            
            result.append({
                "checkup_id": checkup.id,
                "property_id": prop.id,
                "property_title": prop.title,
                "lease_id": checkup.lease_id,
                "tenant_name": tenant.user.first_name + " " + tenant.user.last_name,
                "tenant_email": tenant.user.email,
                "month": checkup.month,
                "is_clean": checkup.is_clean,
                "is_undamaged": checkup.is_undamaged,
                "no_damage": checkup.no_damage,
                "notes": checkup.notes,
                "checked_at": checkup.checked_at
            })
    
    return result

