from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core import engine, settings
from app.models import Base
from app.routers import auth, properties, payments, declarations, issues, notifications, dashboard, invitations, ai

# Create tables
Base.metadata.create_all(bind=engine)

# Create FastAPI app
app = FastAPI(
    title=settings.API_TITLE,
    version=settings.API_VERSION,
    description="Property Management System API for Landlords and Tenants"
)

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=settings.CORS_ALLOW_CREDENTIALS,
    allow_methods=settings.CORS_ALLOW_METHODS,
    allow_headers=settings.CORS_ALLOW_HEADERS,
)

# Include routers
app.include_router(auth.router)
app.include_router(properties.router)
app.include_router(payments.router)
app.include_router(declarations.router)
app.include_router(issues.router)
app.include_router(notifications.router)
app.include_router(dashboard.router)
app.include_router(invitations.router)
app.include_router(ai.router)

@app.get("/health")
def health_check():
    """Health check endpoint"""
    return {"status": "healthy"}

@app.on_event("startup")
def startup_event():
    print("Application starting...")

@app.on_event("shutdown")
def shutdown_event():
    print("Application shutting down...")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
