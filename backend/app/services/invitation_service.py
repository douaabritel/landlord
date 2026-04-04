import secrets
from sqlalchemy.orm import Session
from app.models import Invitation, Property, Lease, TenantProfile, User, UserRole
from app.core.security import hash_password
from fastapi import HTTPException, status
from datetime import datetime, timedelta

class InvitationService:
    @staticmethod
    def create_invitation(db: Session, landlord_id: int, property_id: int, email: str = None):
        """Create an invitation token for a property"""
        # Verify property exists and belongs to landlord
        property_obj = db.query(Property).filter(Property.id == property_id).first()
        if not property_obj:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Property not found"
            )
        
        # Verify landlord owns this property
        if property_obj.landlord_id != landlord_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Not authorized to invite for this property"
            )
        
        # Generate secure token
        token = secrets.token_urlsafe(32)
        
        # Create invitation
        invitation = Invitation(
            token=token,
            property_id=property_id,
            email=email,
            created_by=landlord_id
        )
        db.add(invitation)
        db.commit()
        db.refresh(invitation)
        
        return invitation
    
    @staticmethod
    def get_invitation_by_token(db: Session, token: str):
        """Get invitation by token"""
        invitation = db.query(Invitation).filter(Invitation.token == token).first()
        if not invitation:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Invalid invitation token"
            )
        
        if invitation.is_used:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invitation has already been used"
            )
        
        return invitation
    
    @staticmethod
    def signup_with_invitation(db: Session, token: str, first_name: str, last_name: str, 
                               email: str, phone_number: str, password: str):
        """Create tenant user with invitation"""
        # Get and validate invitation
        invitation = InvitationService.get_invitation_by_token(db, token)
        
        # Check if email already exists
        existing_user = db.query(User).filter(User.email == email).first()
        if existing_user:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email already registered"
            )
        
        # Create tenant user
        hashed_password = hash_password(password)
        tenant_user = User(
            email=email,
            first_name=first_name,
            last_name=last_name,
            phone_number=phone_number,
            password_hash=hashed_password,
            role=UserRole.TENANT
        )
        db.add(tenant_user)
        db.flush()
        
        # Create tenant profile
        tenant_profile = TenantProfile(user_id=tenant_user.id)
        db.add(tenant_profile)
        db.flush()
        
        # Create lease (assign tenant to property)
        property_obj = db.query(Property).filter(Property.id == invitation.property_id).first()
        
        start_date = datetime.utcnow()
        lease = Lease(
            property_id=invitation.property_id,
            tenant_id=tenant_profile.id,
            start_date=start_date,
            end_date=start_date + timedelta(days=365),  # 1-year lease
            monthly_rent=property_obj.monthly_rent,
            payment_due_day=start_date.day,  # Payment due on the same day each month
            is_active=True
        )
        db.add(lease)
        db.flush()
        
        # Mark property as occupied
        property_obj.is_available = False
        
        # Mark invitation as used
        invitation.is_used = True
        invitation.used_at = datetime.utcnow()
        
        db.commit()
        db.refresh(tenant_user)
        
        return tenant_user
