from sqlalchemy.orm import Session
from app.models import Property, Lease, TenantProfile
from fastapi import HTTPException, status

class PropertyService:
    @staticmethod
    def create_property(db: Session, landlord_id: int, property_data: dict):
        """Create a new property"""
        new_property = Property(
            landlord_id=landlord_id,
            **property_data
        )
        db.add(new_property)
        db.commit()
        db.refresh(new_property)
        return new_property
    
    @staticmethod
    def get_landlord_properties(db: Session, landlord_id: int):
        """Get all properties for a landlord"""
        properties = db.query(Property).filter(Property.landlord_id == landlord_id).all()
        # Update is_available based on active leases
        for prop in properties:
            prop.is_available = not prop.has_active_lease
        return properties
    
    @staticmethod
    def get_property(db: Session, property_id: int):
        """Get a specific property"""
        property = db.query(Property).filter(Property.id == property_id).first()
        if not property:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Property not found"
            )
        # Update is_available based on active leases
        property.is_available = not property.has_active_lease
        return property
    
    @staticmethod
    def update_property(db: Session, property_id: int, update_data: dict):
        """Update a property"""
        property = PropertyService.get_property(db, property_id)
        for key, value in update_data.items():
            if value is not None:
                setattr(property, key, value)
        db.commit()
        db.refresh(property)
        return property
    
    @staticmethod
    def delete_property(db: Session, property_id: int):
        """Delete a property"""
        property = PropertyService.get_property(db, property_id)
        db.delete(property)
        db.commit()
        return {"message": "Property deleted successfully"}
    
    @staticmethod
    def assign_tenant(db: Session, property_id: int, tenant_id: int, monthly_rent: float, start_date, end_date=None):
        """Assign a tenant to a property"""
        property = PropertyService.get_property(db, property_id)
        
        # Check if tenant exists
        tenant_profile = db.query(TenantProfile).filter(TenantProfile.id == tenant_id).first()
        if not tenant_profile:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Tenant not found"
            )
        
        # Create lease
        lease = Lease(
            property_id=property_id,
            tenant_id=tenant_id,
            monthly_rent=monthly_rent,
            start_date=start_date,
            end_date=end_date,
            payment_due_day=start_date.day  # Payment due on the same day each month
        )
        db.add(lease)
        db.commit()
        db.refresh(lease)
        return lease
    
    @staticmethod
    def get_property_tenants(db: Session, property_id: int):
        """Get all tenants for a property"""
        leases = db.query(Lease).filter(
            Lease.property_id == property_id,
            Lease.is_active == True
        ).all()
        return leases
