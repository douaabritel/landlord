from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core import get_db
from app.schemas import SignupRequest, LoginRequest, TokenResponse, UserResponse
from app.services.auth_service import AuthService
from app.models import User

router = APIRouter(prefix="/auth", tags=["auth"])

@router.post("/signup", response_model=TokenResponse)
def signup(signup_data: SignupRequest, db: Session = Depends(get_db)):
    """Register a new user (landlord or tenant)"""
    user = AuthService.register_user(
        db=db,
        email=signup_data.email,
        first_name=signup_data.first_name,
        last_name=signup_data.last_name,
        phone_number=signup_data.phone_number,
        password=signup_data.password,
        role=signup_data.role.value,
        cin=signup_data.cin
    )
    
    return {
        "access_token": "generated_on_login",
        "user_id": user.id,
        "role": user.role.value,
        "message": "User created successfully, please login"
    }

@router.post("/login", response_model=TokenResponse)
def login(login_data: LoginRequest, db: Session = Depends(get_db)):
    """Login and get JWT token"""
    result = AuthService.login_user(db, login_data.email, login_data.password)
    return result

@router.get("/me", response_model=UserResponse)
def get_me(current_user: dict = Depends(get_db)):
    """Get current user info"""
    # This is a placeholder - you need to inject current_user properly
    # See the security.py for proper dependency injection
    pass
