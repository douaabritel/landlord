from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from app.core.config import settings

# Create database engine
engine_kwargs = {
    "connect_args": {"check_same_thread": False}
} if "sqlite" in settings.DATABASE_URL else {
    "pool_pre_ping": True,
    "pool_recycle": 3600,
    "connect_args": {"connect_timeout": 10}
}

engine = create_engine(
    settings.DATABASE_URL,
    **engine_kwargs
)

# Create session factory
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
