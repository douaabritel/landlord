# Quick Reference: AI Quota Protection

## What Changed?

Your AI Insights feature now has **3-layer protection** against free tier quota limits:

### Layer 1: Smart Caching ✅
- Saves last 6 hours of AI analysis
- Reuses if portfolio data hasn't changed
- Saves ~90% of API calls for unchanged portfolios

### Layer 2: Intelligent Fallback ✅
- When API quota exceeded: Serves cached result OR generates basic analysis
- Portfolio score, revenue forecast, alerts all calculated from raw data
- User never sees an error

### Layer 3: Status Visibility ✅
- Shows "📦 Cached (6h)" if serving old analysis
- Shows "⚡ Basic Mode" if using fallback
- Explains why (API quota limit, etc.)

---

## User Experience

**Scenario 1: Normal Usage** (portfolio unchanged)
```
Day 1, 2pm: Click AI → Fresh API call ✓
Day 1, 3pm: Click AI → "📦 Cached (6h)" badge (instant, no API call)
Day 1, 6pm: Click AI → Still "📦 Cached (6h)" (within 6h window)
```

**Scenario 2: Portfolio Changed**
```
Day 1, 2pm: Click AI → Fresh API call ✓
Day 1, 3pm: Add payment → Cache invalidated
Day 1, 4pm: Click AI → Fresh API call again ✓
```

**Scenario 3: API Quota Exceeded**
```
Normally: Click AI → API call → Success ✓
After quota hit: Click AI → "⚡ Basic Mode" badge → Still see insights ✓
                 ("Using basic portfolio analysis - quota limit reached")
```

---

## Technical Changes

### Backend (`app/routers/ai.py`)
- **Added**: Cache storage, hash generation, fallback insight generation
- **Modified**: `/ai/insights` endpoint returns extra fields
- **No breaking changes**: Old frontend still works

### Frontend (`src/pages/LandlordDashboard.jsx`)
- **Added**: Status badges in header (Cached/Basic Mode)
- **Added**: Explanation message with reason
- **No breaking changes**: Always displays results (never errors)

---

## Configuration

Nothing to configure! System works automatically:
- Cache duration: 6 hours (hardcoded, can adjust in `ai.py` line 20)
- Fallback logic: Always active

---

## Monitoring

**To see if fallback is being used:**
1. Open browser DevTools (F12)
2. Go to Network tab
3. Filter for `/ai/insights`
4. Check response JSON for:
   - `"fallback_used": true` → Fallback active
   - `"cached": true` → Serving cache
   - Neither → Fresh API call

**Example response:**
```json
{
  "portfolio_score": 72,
  "monthly_revenue_forecast": 4250,
  "alerts": [...],
  "tenant_risks": [...],
  "opportunities": [...],
  "cached": true,
  "fallback_used": false,
  "cache_reason": "API quota exceeded - serving cached results"
}
```

---

## When to Restart Backend

Cache is cleared on server restart. Restart backend if:
- You want to force a fresh API call
- You're debugging cache behavior
- Moving to a new day (prefer fresh data)

```bash
# Restart backend to clear cache
cd backend
source venv/bin/activate
python -m uvicorn app.main:app --reload --port 8000
```

---

## Performance Impact

✅ **Positive:**
- 90% fewer API calls for normal usage
- Instant results when cached (no API latency)
- Users never hit quota errors

⚠️ **Trade-off:**
- Cache is in-memory only (resets on server restart)
- Data can be up to 6 hours stale
- Fallback insights are basic (not AI-powered)

---

## FAQ

**Q: Will fallback insights be accurate?**
A: They're calculated from actual data (payments, properties, issues), not AI-powered. Less sophisticated but still useful.

**Q: Can I customize cache duration?**
A: Yes, edit `app/routers/ai.py` line 20:
```python
CACHE_DURATION_HOURS = 6  # Change to 12, 24, etc.
```

**Q: Does cache survive server restart?**
A: No. Cache is in-memory. Consider Redis for production persistence.

**Q: What if data changes?**
A: Cache automatically invalidates (via MD5 hash comparison).

**Q: Can I see API usage?**
A: Not built-in yet. Check Google Cloud Console for exact quota usage.

---

## Next Steps (Optional)

Consider for future enhancement:
- [ ] Redis-based cache for persistence
- [ ] Manual "Refresh Analysis" button
- [ ] API quota monitoring dashboard
- [ ] Per-user rate limiting
- [ ] Cost analysis (API calls × free tier limit)
