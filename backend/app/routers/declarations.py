from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core import get_db, get_current_tenant, get_current_user
from app.schemas import MonthlyDeclarationCreate, MonthlyDeclarationResponse
from app.models import MonthlyDeclaration, Lease, TenantProfile
from app.services.notification_service import NotificationService
from typing import List

router = APIRouter(prefix="/declarations", tags=["declarations"])

@router.post("/monthly", response_model=MonthlyDeclarationResponse)
def submit_monthly_declaration(
    declaration_data: MonthlyDeclarationCreate,
    current_user: dict = Depends(get_current_tenant),
    db: Session = Depends(get_db)
):
    """Submit a monthly declaration (mandatory before payment)"""
    
    # Verify tenant owns this lease
    lease = db.query(Lease).filter(Lease.id == declaration_data.lease_id).first()
    if not lease:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lease not found")
    
    tenant_profile = db.query(TenantProfile).filter(
        TenantProfile.user_id == current_user["user_id"]
    ).first()
    if not tenant_profile or lease.tenant_id != tenant_profile.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized")
    
    # Check if already declared for this month
    existing = db.query(MonthlyDeclaration).filter(
        MonthlyDeclaration.lease_id == declaration_data.lease_id,
        MonthlyDeclaration.month == declaration_data.month
    ).first()
    
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Declaration already submitted for this month"
        )
    
    # Create declaration
    declaration = MonthlyDeclaration(
        **declaration_data.model_dump()
    )
    db.add(declaration)
    db.commit()
    db.refresh(declaration)
    
    # Send notification
    NotificationService.send_declaration_submitted(db, current_user["user_id"], declaration_data.month)
    
    return declaration

@router.get("/monthly/{lease_id}", response_model=List[MonthlyDeclarationResponse])
def get_lease_declarations(
    lease_id: int,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get all declarations for a lease"""
    declarations = db.query(MonthlyDeclaration).filter(
        MonthlyDeclaration.lease_id == lease_id
    ).all()
    return declarations

@router.get("/monthly/{lease_id}/{month}", response_model=MonthlyDeclarationResponse)
def get_month_declaration(
    lease_id: int,
    month: str,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get declaration for a specific month"""
    declaration = db.query(MonthlyDeclaration).filter(
        MonthlyDeclaration.lease_id == lease_id,
        MonthlyDeclaration.month == month
    ).first()
    
    if not declaration:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No declaration found for this month"
        )
    return declaration
