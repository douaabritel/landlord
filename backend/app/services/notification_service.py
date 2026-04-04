from sqlalchemy.orm import Session
from app.models import Notification
from datetime import datetime

class NotificationService:
    @staticmethod
    def create_notification(
        db: Session,
        user_id: int,
        title: str,
        message: str,
        notification_type: str,
        related_id: int = None
    ):
        """Create a notification"""
        notification = Notification(
            user_id=user_id,
            title=title,
            message=message,
            notification_type=notification_type,
            related_id=related_id
        )
        db.add(notification)
        db.commit()
        db.refresh(notification)
        return notification
    
    @staticmethod
    def get_user_notifications(db: Session, user_id: int, limit: int = 50):
        """Get notifications for a user"""
        return db.query(Notification).filter(
            Notification.user_id == user_id
        ).order_by(Notification.created_at.desc()).limit(limit).all()
    
    @staticmethod
    def mark_as_read(db: Session, notification_id: int):
        """Mark notification as read"""
        notification = db.query(Notification).filter(Notification.id == notification_id).first()
        if notification:
            notification.is_read = True
            db.commit()
        return notification
    
    @staticmethod
    def send_rent_due_reminder(db: Session, user_id: int, property_title: str, amount: float):
        """Send rent due reminder"""
        return NotificationService.create_notification(
            db,
            user_id,
            "Rent Due",
            f"Rent for {property_title} (${amount}) is due",
            "rent_due"
        )
    
    @staticmethod
    def send_payment_success(db: Session, user_id: int, amount: float, property_title: str):
        """Send payment success notification"""
        return NotificationService.create_notification(
            db,
            user_id,
            "Payment Successful",
            f"Payment of ${amount} for {property_title} was successful",
            "payment_success"
        )
    
    @staticmethod
    def send_issue_submitted(db: Session, landlord_id: int, title: str, property_title: str):
        """Send issue declaration notification to landlord"""
        return NotificationService.create_notification(
            db,
            landlord_id,
            "New Issue Report",
            f"New issue: {title} at {property_title}",
            "issue_declared"
        )
    
    @staticmethod
    def send_issue_fixed(db: Session, tenant_id: int, title: str, property_title: str):
        """Send issue fixed notification to tenant"""
        return NotificationService.create_notification(
            db,
            tenant_id,
            "Issue Fixed",
            f"Your issue \"{title}\" at {property_title} has been resolved",
            "issue_fixed"
        )
    
    @staticmethod
    def send_declaration_submitted(db: Session, user_id: int, month: str):
        """Send declaration submitted notification"""
        return NotificationService.create_notification(
            db,
            user_id,
            "Declaration Submitted",
            f"Monthly declaration for {month} has been submitted",
            "declaration_submitted"
        )
