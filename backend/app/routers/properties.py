from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core import get_db, get_current_landlord, get_current_tenant, get_current_user
from app.schemas import PropertyCreate, PropertyUpdate, PropertyResponse, LeaseResponse
from app.services.property_service import PropertyService
from app.models import Property, Lease
from typing import List
from datetime import datetime

router = APIRouter(prefix="/properties", tags=["properties"])

@router.post("/", response_model=PropertyResponse)
def create_property(
    property_data: PropertyCreate,
    current_user: dict = Depends(get_current_landlord),
    db: Session = Depends(get_db)
):
    """Create a new property (landlord only)"""
    from app.models import LandlordProfile
    
    # Get landlord profile
    landlord = db.query(LandlordProfile).filter(LandlordProfile.user_id == current_user["user_id"]).first()
    if not landlord:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Landlord profile not found")
    
    property = PropertyService.create_property(db, landlord.id, property_data.model_dump())
    return property

@router.get("/", response_model=List[PropertyResponse])
def get_properties(
    current_user: dict = Depends(get_current_landlord),
    db: Session = Depends(get_db)
):
    """Get all properties for the current landlord"""
    from app.models import LandlordProfile
    
    landlord = db.query(LandlordProfile).filter(LandlordProfile.user_id == current_user["user_id"]).first()
    if not landlord:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Landlord profile not found")
    
    properties = PropertyService.get_landlord_properties(db, landlord.id)
    return properties

@router.get("/tenant/leases", response_model=List[dict])
def get_tenant_leases(
    current_user: dict = Depends(get_current_tenant),
    db: Session = Depends(get_db)
):
    """Get all leases for the current tenant"""
    from app.models import TenantProfile
    
    tenant = db.query(TenantProfile).filter(
        TenantProfile.user_id == current_user["user_id"]
    ).first()
    
    if not tenant:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Tenant profile not found")
    
    leases = db.query(Lease).filter(
        Lease.tenant_id == tenant.id,
        Lease.is_active == True
    ).all()
    
    # Return lease data with property information
    lease_data = []
    for lease in leases:
        lease_data.append({
            "lease_id": lease.id,
            "property_id": lease.property_id,
            "property_title": lease.property.title,
            "property_address": lease.property.address,
            "property_city": lease.property.city,
            "monthly_rent": lease.monthly_rent,
            "start_date": lease.start_date,
            "is_active": lease.is_active
        })
    
    return lease_data

@router.get("/{property_id}", response_model=PropertyResponse)
def get_property(
    property_id: int,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get a specific property"""
    property = PropertyService.get_property(db, property_id)
    return property

@router.put("/{property_id}", response_model=PropertyResponse)
def update_property(
    property_id: int,
    property_update: PropertyUpdate,
    current_user: dict = Depends(get_current_landlord),
    db: Session = Depends(get_db)
):
    """Update a property"""
    property = PropertyService.update_property(db, property_id, property_update.model_dump(exclude_unset=True))
    return property

@router.delete("/{property_id}")
def delete_property(
    property_id: int,
    current_user: dict = Depends(get_current_landlord),
    db: Session = Depends(get_db)
):
    """Delete a property"""
    return PropertyService.delete_property(db, property_id)

@router.post("/{property_id}/assign-tenant", response_model=LeaseResponse)
def assign_tenant(
    property_id: int,
    tenant_id: int,
    monthly_rent: float,
    start_date: datetime,
    end_date: datetime = None,
    current_user: dict = Depends(get_current_landlord),
    db: Session = Depends(get_db)
):
    """Assign a tenant to a property"""
    lease = PropertyService.assign_tenant(
        db, property_id, tenant_id, monthly_rent, start_date, end_date
    )
    return lease

@router.get("/{property_id}/tenants", response_model=List[LeaseResponse])
def get_property_tenants(
    property_id: int,
    current_user: dict = Depends(get_current_landlord),
    db: Session = Depends(get_db)
):
    """Get all tenants for a property"""
    leases = PropertyService.get_property_tenants(db, property_id)
    return leases
