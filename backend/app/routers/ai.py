import json
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core import get_db, get_current_landlord
from app.models import LandlordProfile, Property, Lease, Payment, PropertyCheckup, IssueDeclaration, User
from app.core.config import settings
from datetime import datetime, timedelta
from functools import lru_cache
import hashlib

router = APIRouter(prefix="/ai", tags=["ai"])

try:
    import google.generativeai as genai
    GEMINI_AVAILABLE = True
except ImportError:
    GEMINI_AVAILABLE = False

# Cache configuration
CACHE_DURATION_HOURS = 6
CACHE_STORE = {}  # {landlord_id: {"timestamp": datetime, "data": {...}, "hash": "..."}}
MAX_CACHE_AGE = timedelta(hours=CACHE_DURATION_HOURS)
API_CALL_COUNTER = {}  # Track API calls per landlord


def _get_portfolio_hash(portfolio_data: dict) -> str:
    """Generate hash of portfolio data to detect changes"""
    try:
        data_str = json.dumps(portfolio_data, sort_keys=True, default=str)
        return hashlib.md5(data_str.encode()).hexdigest()
    except:
        return ""


def _is_cache_valid(landlord_id: int, current_portfolio_hash: str) -> bool:
    """Check if cached insights are still valid"""
    if landlord_id not in CACHE_STORE:
        return False
    
    cache = CACHE_STORE[landlord_id]
    age = datetime.utcnow() - cache["timestamp"]
    
    # Invalidate if too old or data changed
    if age > MAX_CACHE_AGE or cache["hash"] != current_portfolio_hash:
        return False
    
    return True


def _get_cached_insights(landlord_id: int) -> dict:
    """Retrieve cached insights if available"""
    if landlord_id in CACHE_STORE:
        return CACHE_STORE[landlord_id]["data"]
    return None


def _cache_insights(landlord_id: int, insights: dict, portfolio_hash: str):
    """Store insights in cache"""
    CACHE_STORE[landlord_id] = {
        "timestamp": datetime.utcnow(),
        "data": insights,
        "hash": portfolio_hash
    }


def _build_portfolio_context(db: Session, landlord_id: int) -> dict:
    """Build portfolio context for AI analysis"""
    
    # Get all properties for landlord
    properties = db.query(Property).filter(Property.landlord_id == landlord_id).all()
    
    if not properties:
        return {
            "properties": [],
            "leases": [],
            "payments_last_3_months": [],
            "declarations_last_3_months": [],
            "issues": []
        }
    
    property_ids = [p.id for p in properties]
    
    # Get all leases
    leases = db.query(Lease).filter(Lease.property_id.in_(property_ids)).all()
    lease_ids = [l.id for l in leases]
    
    # Get last 3 months of payments
    three_months_ago = datetime.utcnow() - timedelta(days=90)
    payments = db.query(Payment).filter(
        Payment.lease_id.in_(lease_ids),
        Payment.payment_date >= three_months_ago
    ).all()
    
    # Get last 3 months of declarations
    declarations = db.query(PropertyCheckup).filter(
        PropertyCheckup.lease_id.in_(lease_ids),
        PropertyCheckup.checked_at >= three_months_ago
    ).all()
    
    # Get all open issues
    issues = db.query(IssueDeclaration).filter(
        IssueDeclaration.property_id.in_(property_ids),
        IssueDeclaration.status == "open"
    ).all()
    
    # Format properties
    properties_list = [
        {
            "id": p.id,
            "title": p.title,
            "city": p.city,
            "bedrooms": p.bedrooms,
            "bathrooms": p.bathrooms,
            "monthly_rent": p.monthly_rent,
            "is_available": p.is_available
        }
        for p in properties
    ]
    
    # Format leases with tenant names
    leases_list = []
    for lease in leases:
        tenant_user = db.query(User).filter(User.id == lease.tenant.user_id).first()
        leases_list.append({
            "id": lease.id,
            "property_id": lease.property_id,
            "tenant_name": f"{tenant_user.first_name} {tenant_user.last_name}" if tenant_user else "Unknown",
            "tenant_email": tenant_user.email if tenant_user else "unknown@example.com",
            "start_date": lease.start_date.isoformat(),
            "monthly_rent": lease.monthly_rent,
            "is_active": lease.is_active
        })
    
    # Format payments
    payments_list = [
        {
            "lease_id": p.lease_id,
            "amount": p.amount,
            "commission": p.commission_amount,
            "landlord_gets": p.landlord_amount,
            "month": p.month,
            "status": p.payment_status,
            "payment_date": p.payment_date.isoformat()
        }
        for p in payments
    ]
    
    # Format declarations
    declarations_list = [
        {
            "lease_id": d.lease_id,
            "property_id": d.property_id,
            "month": d.month,
            "condition": f"Clean: {d.is_clean}, Undamaged: {d.is_undamaged}, No Damage: {d.no_damage}",
            "notes": d.notes,
            "checked_at": d.checked_at.isoformat() if d.checked_at else None
        }
        for d in declarations
    ]
    
    # Format issues
    issues_list = [
        {
            "property_id": i.property_id,
            "category": i.category,
            "title": i.title,
            "description": i.description,
            "status": i.status,
            "severity": i.severity if hasattr(i, 'severity') else "unknown",
            "created_at": i.created_at.isoformat() if hasattr(i, 'created_at') else None
        }
        for i in issues
    ]
    
    return {
        "properties": properties_list,
        "leases": leases_list,
        "payments_last_3_months": payments_list,
        "declarations_last_3_months": declarations_list,
        "issues": issues_list
    }


def _generate_fallback_insights(context: dict) -> dict:
    """Generate basic insights from portfolio data without API call"""
    total_rent = sum(lease["monthly_rent"] for lease in context["leases"])
    total_commission = sum(p["commission"] for p in context["payments_last_3_months"])
    
    # Count payment statuses
    late_count = sum(1 for p in context["payments_last_3_months"] if p["status"] == "late")
    early_count = sum(1 for p in context["payments_last_3_months"] if p["status"] == "early")
    
    # Calculate score based on payment history
    portfolio_score = 60
    if late_count == 0 and early_count > len(context["payments_last_3_months"]) * 0.5:
        portfolio_score = 85
    elif late_count > 0:
        portfolio_score = max(40, 60 - (late_count * 5))
    
    alerts = []
    if late_count > 0:
        alerts.append({
            "level": "high",
            "property": "Overall Portfolio",
            "message": f"{late_count} late payment(s) detected. Please contact your tenants to regularize payments."
        })
    
    if len(context["issues"]) > 0:
        alerts.append({
            "level": "medium",
            "property": "Maintenance",
            "message": f"{len(context['issues'])} open issue(s) awaiting resolution."
        })
    
    opportunities = []
    if total_rent > 0:
        opportunities.append({
            "property": "Revenue",
            "suggestion": "Your rental income is regular and well-managed.",
            "impact": f"+{total_rent} MAD/month"
        })
    
    return {
        "portfolio_score": portfolio_score,
        "monthly_revenue_forecast": int(total_rent * 0.85),  # 85% after commission
        "alerts": alerts,
        "tenant_risks": [
            {"tenant": lease["tenant_name"], "score": "low" if lease["is_active"] else "medium", 
             "reason": "Active tenant" if lease["is_active"] else "Contract potentially expired"}
            for lease in context["leases"][:3]
        ],
        "opportunities": opportunities
    }


@router.post("/insights")
def get_ai_insights(
    current_user: dict = Depends(get_current_landlord),
    db: Session = Depends(get_db)
):
    """Get AI insights for landlord's portfolio using Gemini with caching"""
    
    if not GEMINI_AVAILABLE:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="AI service not available. Please install google-generativeai."
        )
    
    if not settings.GEMINI_API_KEY:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Gemini API key not configured"
        )
    
    # Get landlord profile
    landlord = db.query(LandlordProfile).filter(
        LandlordProfile.user_id == current_user["user_id"]
    ).first()
    
    if not landlord:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Landlord profile not found"
        )
    
    # Build portfolio context
    context = _build_portfolio_context(db, landlord.id)
    
    if not context["properties"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No properties found in your portfolio"
        )
    
    # Check cache
    portfolio_hash = _get_portfolio_hash(context)
    if _is_cache_valid(landlord.id, portfolio_hash):
        cached = _get_cached_insights(landlord.id)
        if cached:
            cached["cached"] = True
            return cached
    
    # Configure Gemini
    genai.configure(api_key=settings.GEMINI_API_KEY)
    model = genai.GenerativeModel("gemini-2.5-pro")
    
    # System prompt for AI
    system_prompt = """You are IMMO·AI, a property risk intelligence engine for a rental property management platform.
Analyze the landlord's portfolio data and return a JSON object with exactly this structure:
{
  "portfolio_score": <integer 0-100>,
  "monthly_revenue_forecast": <integer in MAD>,
  "alerts": [{ "level": "high|medium|low", "property": "<name>", "message": "<actionable insight>" }],
  "tenant_risks": [{ "tenant": "<name>", "score": "high|medium|low", "reason": "<reason>" }],
  "opportunities": [{ "property": "<name>", "suggestion": "<suggestion>", "impact": "<ex: +1200 MAD/month>" }]
}
Return ONLY valid JSON. No markdown, no explanations."""
    
    # Prepare message
    message = f"""{system_prompt}

Here is the portfolio data:
{json.dumps(context, indent=2, ensure_ascii=False)}

Analyze this portfolio and return ONLY the JSON."""
    
    try:
        # Call Gemini API
        response = model.generate_content(message)
        
        # Extract and parse JSON response
        response_text = response.text.strip()
        
        # Try to parse JSON
        if response_text.startswith("```json"):
            response_text = response_text[7:-3]  # Remove markdown code blocks
        elif response_text.startswith("```"):
            response_text = response_text[3:-3]
        
        insights = json.loads(response_text)
        
        # Validate structure
        required_fields = ["portfolio_score", "monthly_revenue_forecast", "alerts", "tenant_risks", "opportunities"]
        for field in required_fields:
            if field not in insights:
                insights[field] = [] if field != "portfolio_score" and field != "monthly_revenue_forecast" else (50 if field == "portfolio_score" else 0)
        
        # Cache successful response
        _cache_insights(landlord.id, insights, portfolio_hash)
        insights["cached"] = False
        return insights
        
    except json.JSONDecodeError as e:
        # If JSON parsing fails, try fallback
        fallback = _generate_fallback_insights(context)
        fallback["cached"] = False
        fallback["fallback_used"] = True
        fallback["fallback_reason"] = f"API response format invalid: {str(e)}"
        return fallback
    except Exception as e:
        error_msg = str(e)
        
        # Check if it's a quota error
        if "429" in error_msg or "quota" in error_msg.lower():
            # Return cached data if available, otherwise generate fallback
            cached = _get_cached_insights(landlord.id)
            if cached:
                cached["cached"] = True
                cached["cache_reason"] = "API quota exceeded - serving cached results"
                return cached
            
            # Generate fallback insights
            fallback = _generate_fallback_insights(context)
            fallback["cached"] = False
            fallback["fallback_used"] = True
            fallback["fallback_reason"] = "API quota exceeded - using basic analysis"
            return fallback
        
        # For other errors, return fallback
        fallback = _generate_fallback_insights(context)
        fallback["cached"] = False
        fallback["fallback_used"] = True
        fallback["fallback_reason"] = f"AI service temporarily unavailable: {error_msg}"
        return fallback
