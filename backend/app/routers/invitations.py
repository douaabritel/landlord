from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core import get_db, get_current_user
from app.schemas import CreateInvitationRequest, InvitationResponse
from app.services.invitation_service import InvitationService

router = APIRouter(prefix="/invitations", tags=["invitations"])

@router.post("/", response_model=InvitationResponse)
def create_invitation(
    request: CreateInvitationRequest,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Create an invitation for a tenant (landlord only)"""
    if current_user["role"] != "landlord":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only landlords can create invitations"
        )
    
    # Get landlord_id from user
    from app.models import User, LandlordProfile, Property
    user = db.query(User).filter(User.id == current_user["user_id"]).first()
    landlord_profile = db.query(LandlordProfile).filter(LandlordProfile.user_id == user.id).first()
    
    invitation = InvitationService.create_invitation(
        db=db,
        landlord_id=landlord_profile.id,
        property_id=request.property_id,
        email=request.email
    )
    
    # Get property details to include monthly rent
    property_obj = db.query(Property).filter(Property.id == request.property_id).first()
    
    return InvitationResponse(
        **invitation.__dict__,
        invite_link=f"/signup?token={invitation.token}",
        monthly_rent=property_obj.monthly_rent if property_obj else None
    )

@router.get("/{token}", response_model=InvitationResponse)
def get_invitation(token: str, db: Session = Depends(get_db)):
    """Get invitation details by token (public)"""
    from app.models import Property
    invitation = InvitationService.get_invitation_by_token(db, token)
    
    # Get property details to include monthly rent
    property_obj = db.query(Property).filter(Property.id == invitation.property_id).first()
    
    return InvitationResponse(
        **invitation.__dict__,
        invite_link=f"/signup?token={token}",
        monthly_rent=property_obj.monthly_rent if property_obj else None
    )
