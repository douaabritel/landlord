from sqlalchemy.orm import Session
from app.models import User, LandlordProfile, TenantProfile, UserRole
from app.core.security import hash_password, verify_password, create_access_token
from fastapi import HTTPException, status

class AuthService:
    @staticmethod
    def register_user(db: Session, email: str, first_name: str, last_name: str, phone_number: str, password: str, role: str, cin: str = None):
        # Check if user exists
        existing_user = db.query(User).filter(User.email == email).first()
        if existing_user:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email already registered"
            )
        
        # Create user
        hashed_password = hash_password(password)
        new_user = User(
            email=email,
            first_name=first_name,
            last_name=last_name,
            phone_number=phone_number,
            password_hash=hashed_password,
            role=UserRole(role),
            cin=cin
        )
        db.add(new_user)
        db.flush()  # Get user ID without committing
        
        # Create role-specific profile
        if role == "landlord":
            landlord_profile = LandlordProfile(user_id=new_user.id)
            db.add(landlord_profile)
        elif role == "tenant":
            tenant_profile = TenantProfile(user_id=new_user.id)
            db.add(tenant_profile)
        
        db.commit()
        db.refresh(new_user)
        
        return new_user
    
    @staticmethod
    def login_user(db: Session, email: str, password: str):
        user = db.query(User).filter(User.email == email).first()
        
        if not user or not verify_password(password, user.password_hash):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid email or password"
            )
        
        if not user.is_active:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Account is inactive"
            )
        
        token = create_access_token(user.id, user.role.value)
        
        return {
            "access_token": token,
            "token_type": "bearer",
            "user_id": user.id,
            "role": user.role.value,
            "first_name": user.first_name
        }
    
    @staticmethod
    def get_user(db: Session, user_id: int):
        user = db.query(User).filter(User.id == user_id).first()
        if not user:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="User not found"
            )
        return user
