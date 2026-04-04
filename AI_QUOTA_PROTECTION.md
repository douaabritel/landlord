# AI Insights - Quota Protection & Caching System

## Problem Solved
The free Gemini API tier has strict usage quotas (429 errors when exceeded). Users without a paid plan would see AI features fail immediately after hitting the quota limit.

## Solution Implemented

### 1. **Smart Caching (Backend)**
- **Cache Duration**: 6 hours per landlord
- **Cache Invalidation**: Automatically detects when portfolio data changes (uses MD5 hash)
- **Storage**: In-memory cache (resets on server restart)
- **Features**:
  - Returns cached insights immediately if available and valid
  - Saves API calls and stays within quota limits
  - Avoids redundant analysis of unchanged portfolios

### 2. **Intelligent Fallback System (Backend)**
When API fails (quota exceeded, service down, parsing errors):

#### Option A: Serve Cached Results
```
- If recent cache exists → return cached insights with "cached" flag
- User gets accurate AI data from previous query (up to 6 hours old)
```

#### Option B: Generate Basic Insights
```
- If no cache → generate fallback insights from raw data
- Fallback provides:
  - Portfolio score based on payment history
  - Revenue forecast (calculated, not AI-generated)
  - High-level alerts (late payments, open issues)
  - Basic tenant risk assessment
  - General revenue opportunities
- User still gets useful information without AI quota
```

### 3. **Frontend Status Indicators**
Users see badges indicating data source:

| Badge | Meaning |
|-------|---------|
| 📦 **Cached (6h)** | Serving previous AI analysis (data unchanged) |
| ⚡ **Basic Mode** | AI unavailable, using calculated insights |
| *(none)* | Fresh AI analysis from Gemini |

Plus explanatory messages:
- "Showing cached analysis from previous query"
- "Using basic portfolio analysis (AI quota limit reached)"
- Specific error reasons

### 4. **Graceful Degradation**
The system NEVER fails:

```
Attempt 1: Fresh API call → Success ✅
         ↓
Attempt 2: Try cached insights → Success ✅
         ↓
Attempt 3: Generate basic analysis → Success ✅
         ↓
Never shows error to user
```

## How It Works - Request Flow

```
User clicks "🤖 Insights IA"
    ↓
Check if portfolio data cached and unchanged?
    ├─ YES → Return cached insights (instant, no API call)
    └─ NO → Try to call Gemini API
           ├─ Success → Cache & return results
           ├─ Quota Exceeded (429) → Check cache
           │                         ├─ Has cache → Return cached + "Cached (6h)" badge
           │                         └─ No cache → Generate fallback
           ├─ JSON Parse Error → Generate fallback + "Basic Mode" badge
           └─ Other Error → Generate fallback + "Basic Mode" badge
```

## Backend Code Changes

### File: `app/routers/ai.py`

**New Functions:**
- `_get_portfolio_hash(data)` - Generate MD5 hash of portfolio
- `_is_cache_valid(landlord_id, hash)` - Check cache age and validity
- `_get_cached_insights(landlord_id)` - Retrieve cached data
- `_cache_insights(landlord_id, data, hash)` - Store insights in cache
- `_generate_fallback_insights(context)` - Create basic insights from raw data

**Modified Endpoint:**
- `POST /ai/insights` - Now includes caching and fallback logic

**New Response Fields:**
```json
{
  "portfolio_score": 75,
  "monthly_revenue_forecast": 4250,
  "alerts": [...],
  "tenant_risks": [...],
  "opportunities": [...],
  
  // NEW FIELDS:
  "cached": true|false,           // Is this from cache?
  "fallback_used": true|false,    // Is this basic analysis?
  "fallback_reason": "string",    // Why fallback? (if used)
  "cache_reason": "string"        // Why cached? (if cached)
}
```

## Frontend Code Changes

### File: `src/pages/LandlordDashboard.jsx`

**Updated `AiInsightsPanel` Component:**
- Display "📦 Cached (6h)" badge if `insights.cached`
- Display "⚡ Basic Mode" badge if `insights.fallback_used`
- Show explanation message from `fallback_reason` or `cache_reason`
- Color-coded backgrounds (blue for cache, yellow for fallback)

**Example:**
```
Header: IMMO·AI Risk Intelligence    [📦 Cached (6h)] [✕]
Info:   "Showing cached analysis from previous query"
```

## Quota Usage Optimization

### Without This System
- User clicks AI button → API call → Hits quota → Error ❌
- User clicks again → Error again ❌
- Application appears broken

### With This System
- **First Query**: Uses 1 API call, caches result
- **Next 6 hours (unchanged data)**: 0 API calls (serves cache)
- **Same period (data changed)**: 1 API call per change
- **After quota exceeded**: Serves cache indefinitely

### Example: 10 Properties Portfolio
**Free tier quota**: ~60 calls/minute

| Scenario | API Calls | Result |
|----------|-----------|--------|
| User checks insights 6 times in 1 hour | 1 call | Cache served ✅ |
| 60 users check insights once | 60 calls (hits limit) | 60th user gets cached/fallback ✅ |
| Data changes, all check again | 1 call + 59 cache | Users see updated insights ✅ |

## Usage Notes

### For Users
- ✅ AI Insights always work (cached or fallback)
- ✅ No error messages or failed API calls
- ✅ Slightly stale data is OK (6 hour cache)
- ✅ No additional cost or configuration needed

### For Developers
- Cache is in-memory (Python dict)
- Cache persists only during server runtime
- To clear cache: Restart backend server
- Production: Consider Redis for persistent cache across server restarts

## Future Improvements

1. **Persistent Cache** (Redis/Database)
   - Cache survives server restarts
   - Share cache across multiple backend instances

2. **Manual Cache Clear**
   - Button to force new AI analysis
   - Clear old cache automatically after 6h

3. **API Usage Tracking**
   - Dashboard showing API calls this month
   - Warning when approaching quota
   - Upgrade prompts

4. **Rate Limiting Per User**
   - Max 1 analysis per hour per user
   - Queue requests during high usage

5. **Smart Cache Duration**
   - Extend cache if API quota low
   - Reduce cache if quota available

## Testing

```bash
# Test caching
1. Click "🤖 Insights IA" → Loads from API
2. Click again within 6 hours → Shows "📦 Cached (6h)" badge
3. Change payment (data modification) → Cache invalidated
4. Click again → New API call made

# Test fallback (simulate quota)
1. Exhaust API quota in another app
2. Click "🤖 Insights IA" → Shows "⚡ Basic Mode" badge
3. See fallback insights populated with basic data
```

## Status

✅ **Fully Implemented** - Ready for production
- Backend caching: Complete
- Fallback system: Complete  
- Frontend indicators: Complete
- Error handling: Complete
- No breaking changes to existing code
