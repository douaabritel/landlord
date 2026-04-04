from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core import get_db, get_current_tenant, get_current_landlord, get_current_user
from app.schemas import IssueDeclarationCreate, IssueDeclarationUpdate, IssueDeclarationResponse
from app.services.notification_service import NotificationService
from app.models import IssueDeclaration, Lease, TenantProfile, Property
from typing import List

router = APIRouter(prefix="/issues", tags=["issues"])

@router.post("/", response_model=IssueDeclarationResponse)
def submit_issue(
    issue_data: IssueDeclarationCreate,
    current_user: dict = Depends(get_current_tenant),
    db: Session = Depends(get_db)
):
    """Submit an issue declaration"""
    
    # Verify tenant owns this lease
    lease = db.query(Lease).filter(Lease.id == issue_data.lease_id).first()
    if not lease:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lease not found")
    
    tenant_profile = db.query(TenantProfile).filter(
        TenantProfile.user_id == current_user["user_id"]
    ).first()
    if not tenant_profile or lease.tenant_id != tenant_profile.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized")
    
    # Create issue
    issue = IssueDeclaration(
        **issue_data.model_dump()
    )
    db.add(issue)
    db.commit()
    db.refresh(issue)
    
    # Notify landlord
    property = db.query(Property).filter(Property.id == issue_data.property_id).first()
    if property and property.landlord:
        NotificationService.send_issue_submitted(
            db,
            property.landlord.user_id,
            issue_data.title,
            property.title
        )
    
    return issue

@router.get("/property/{property_id}", response_model=List[IssueDeclarationResponse])
def get_property_issues(
    property_id: int,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get all issues for a property"""
    issues = db.query(IssueDeclaration).filter(
        IssueDeclaration.property_id == property_id
    ).all()
    return issues

@router.get("/{issue_id}", response_model=IssueDeclarationResponse)
def get_issue(
    issue_id: int,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get a specific issue"""
    issue = db.query(IssueDeclaration).filter(IssueDeclaration.id == issue_id).first()
    if not issue:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Issue not found")
    return issue

@router.put("/{issue_id}", response_model=IssueDeclarationResponse)
def update_issue(
    issue_id: int,
    issue_update: IssueDeclarationUpdate,
    current_user: dict = Depends(get_current_landlord),
    db: Session = Depends(get_db)
):
    """Update an issue (landlord only)"""
    issue = db.query(IssueDeclaration).filter(IssueDeclaration.id == issue_id).first()
    if not issue:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Issue not found")
    
    # Check if marking as fixed
    new_status = issue_update.model_dump(exclude_unset=True).get('status')
    if new_status == 'fixed':
        # Notify tenant that issue is fixed
        lease = db.query(Lease).filter(Lease.id == issue.lease_id).first()
        if lease and lease.tenant:
            NotificationService.send_issue_fixed(
                db,
                lease.tenant.user_id,
                issue.title,
                db.query(Property).filter(Property.id == issue.property_id).first().title
            )
    
    for key, value in issue_update.model_dump(exclude_unset=True).items():
        setattr(issue, key, value)
    
    db.commit()
    db.refresh(issue)
    return issue
