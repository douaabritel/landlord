import React, { useState, useEffect } from 'react'
import { dashboardService, aiService } from '../services'
import api from '../services/api'
import { Link } from 'react-router-dom'

// AI Components
const ScoreBadge = ({ score }) => {
  let label, color
  if (score >= 75) {
    label = 'Excellent'
    color = '#10b981'
  } else if (score >= 50) {
    label = 'Moyen'
    color = '#f59e0b'
  } else if (score >= 25) {
    label = 'Faible'
    color = '#f97316'
  } else {
    label = 'Critique'
    color = '#dc2626'
  }
  return (
    <div className="ai-score-badge" style={{ borderColor: color }}>
      <div className="ai-score-number" style={{ color }}>{score}</div>
      <div className="ai-score-label" style={{ color }}>{label}</div>
    </div>
  )
}

const AlertCard = ({ alert }) => {
  let borderColor = '#6b7280'
  let bgColor = '#f3f4f6'
  let levelLabel = 'INFO'
  
  if (alert.level === 'high') {
    borderColor = '#dc2626'
    bgColor = '#fee2e2'
    levelLabel = 'URGENT'
  } else if (alert.level === 'medium') {
    borderColor = '#f97316'
    bgColor = '#fed7aa'
    levelLabel = 'ATTENTION'
  } else if (alert.level === 'low') {
    borderColor = '#10b981'
    bgColor = '#dcfce7'
    levelLabel = 'INFO'
  }
  
  return (
    <div className="ai-alert-card" style={{ borderLeftColor: borderColor }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
        <h4 style={{ margin: '0', fontSize: '15px', fontWeight: '600', color: 'var(--text-dark)' }}>
          {alert.property}
        </h4>
        <span className="ai-alert-level" style={{ backgroundColor: bgColor, color: borderColor }}>
          {levelLabel}
        </span>
      </div>
      <p style={{ margin: '0', fontSize: '14px', color: 'var(--text-light)', lineHeight: '1.5' }}>
        {alert.message}
      </p>
    </div>
  )
}

const RiskRow = ({ risk }) => {
  let badgeColor = '#6b7280'
  if (risk.score === 'high') badgeColor = '#dc2626'
  else if (risk.score === 'medium') badgeColor = '#f97316'
  else if (risk.score === 'low') badgeColor = '#10b981'
  
  return (
    <tr style={{ borderBottom: '1px solid #e5e7eb' }}>
      <td style={{ padding: '12px', fontWeight: '500' }}>{risk.tenant}</td>
      <td style={{ padding: '12px' }}>
        <span className="ai-risk-badge" style={{ backgroundColor: badgeColor + '20', color: badgeColor }}>
          {risk.score.toUpperCase()}
        </span>
      </td>
      <td style={{ padding: '12px', color: 'var(--text-light)', fontSize: '13px' }}>{risk.reason}</td>
    </tr>
  )
}

const OpportunityCard = ({ opp }) => {
  return (
    <div className="ai-opp-card">
      <h4 style={{ margin: '0 0 8px 0', fontSize: '15px', fontWeight: '600', color: 'var(--text-dark)' }}>
        {opp.property}
      </h4>
      <p style={{ margin: '0 0 12px 0', fontSize: '14px', color: 'var(--text-light)', lineHeight: '1.5' }}>
        {opp.suggestion}
      </p>
      <span className="ai-opp-impact">{opp.impact}</span>
    </div>
  )
}

const AiInsightsPanel = ({ insights, onClose, loading, error }) => {
  if (loading) {
    return (
      <div className="ai-panel">
        <div className="ai-panel-header">
          <h2 style={{ margin: '0', fontSize: '20px', fontWeight: '700', color: 'var(--text-dark)' }}>
            IMMO·AI Risk Intelligence
          </h2>
          <button className="ai-close-btn" onClick={onClose}>✕</button>
        </div>
        <div className="ai-skeleton-grid">
          <div className="ai-skeleton"></div>
          <div className="ai-skeleton"></div>
          <div className="ai-skeleton"></div>
          <div className="ai-skeleton"></div>
        </div>
      </div>
    )
  }
  
  if (error) {
    return (
      <div className="ai-panel" style={{ borderLeftColor: '#dc2626' }}>
        <div className="ai-panel-header">
          <h2 style={{ margin: '0', fontSize: '20px', fontWeight: '700', color: 'var(--text-dark)' }}>
            IMMO·AI Risk Intelligence
          </h2>
          <button className="ai-close-btn" onClick={onClose}>✕</button>
        </div>
        <div style={{ padding: '16px', backgroundColor: '#fee2e2', borderRadius: '8px', color: '#991b1b' }}>
          {error}
        </div>
      </div>
    )
  }
  
  if (!insights) return null
  
  return (
    <div className="ai-panel">
      <div className="ai-panel-header">
        <h2 style={{ margin: '0', fontSize: '20px', fontWeight: '700', color: '#1f2937' }}>
          IMMO·AI Risk Intelligence
        </h2>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          {insights.cached && (
            <span style={{ fontSize: '11px', backgroundColor: '#dbeafe', color: '#1e40af', padding: '4px 8px', borderRadius: '4px', fontWeight: '500' }}>
              📦 Cached (6h)
            </span>
          )}
          {insights.fallback_used && (
            <span style={{ fontSize: '11px', backgroundColor: '#fed7aa', color: '#92400e', padding: '4px 8px', borderRadius: '4px', fontWeight: '500' }}>
              ⚡ Basic Mode
            </span>
          )}
          <button className="ai-close-btn" onClick={onClose}>✕</button>
        </div>
      </div>
      
      {(insights.cached || insights.fallback_used) && (
        <div style={{ padding: '12px', backgroundColor: insights.fallback_used ? '#fef3c7' : '#dbeafe', borderRadius: '6px', marginBottom: '12px', fontSize: '12px', color: insights.fallback_used ? '#78350f' : '#1e40af' }}>
          {insights.fallback_reason || insights.cache_reason || (insights.fallback_used ? 'Using basic portfolio analysis (API quota limit reached).' : 'Showing cached analysis from previous query.')}
        </div>
      )}
      
      <div className="ai-top-row">
        <ScoreBadge score={insights.portfolio_score || 50} />
        <div className="ai-forecast-card">
          <div style={{ fontSize: '12px', color: 'rgba(255,255,255,0.8)', fontWeight: '500' }}>
            Monthly Revenue Forecast
          </div>
          <div className="ai-forecast-value">
            {insights.monthly_revenue_forecast?.toLocaleString('fr-FR') || '0'} MAD
          </div>
        </div>
      </div>
      
      {insights.alerts && insights.alerts.length > 0 && (
        <div className="ai-section">
          <h3 style={{ margin: '0 0 16px 0', fontSize: '16px', fontWeight: '600', color: 'var(--text-dark)' }}>
            ⚠️ Alerts ({insights.alerts.length})
          </h3>
          <div className="ai-alerts-list">
            {insights.alerts.map((alert, idx) => (
              <AlertCard key={idx} alert={alert} />
            ))}
          </div>
        </div>
      )}
      
      {insights.tenant_risks && insights.tenant_risks.length > 0 && (
        <div className="ai-section">
          <h3 style={{ margin: '0 0 16px 0', fontSize: '16px', fontWeight: '600', color: 'var(--text-dark)' }}>
            👥 Tenant Risk Assessment ({insights.tenant_risks.length})
          </h3>
          <table className="ai-risk-table">
            <thead>
              <tr style={{ borderBottom: '2px solid #e5e7eb', backgroundColor: '#f9fafb' }}>
                <th style={{ padding: '12px', textAlign: 'left', fontWeight: '600', fontSize: '13px', color: 'var(--text-light)' }}>
                  Tenant
                </th>
                <th style={{ padding: '12px', textAlign: 'left', fontWeight: '600', fontSize: '13px', color: 'var(--text-light)' }}>
                  Risk Level
                </th>
                <th style={{ padding: '12px', textAlign: 'left', fontWeight: '600', fontSize: '13px', color: 'var(--text-light)' }}>
                  Reason
                </th>
              </tr>
            </thead>
            <tbody>
              {insights.tenant_risks.map((risk, idx) => (
                <RiskRow key={idx} risk={risk} />
              ))}
            </tbody>
          </table>
        </div>
      )}
      
      {insights.opportunities && insights.opportunities.length > 0 && (
        <div className="ai-section">
          <h3 style={{ margin: '0 0 16px 0', fontSize: '16px', fontWeight: '600', color: 'var(--text-dark)' }}>
            💡 Opportunities ({insights.opportunities.length})
          </h3>
          <div className="ai-opp-list">
            {insights.opportunities.map((opp, idx) => (
              <OpportunityCard key={idx} opp={opp} />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export const LandlordDashboard = () => {
  const [stats, setStats] = useState(null)
  const [checkups, setCheckups] = useState([])
  const [recentPayments, setRecentPayments] = useState([])
  const [overduePayments, setOverduePayments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  
  // AI State
  const [aiInsights, setAiInsights] = useState(null)
  const [aiLoading, setAiLoading] = useState(false)
  const [aiError, setAiError] = useState('')
  const [showAi, setShowAi] = useState(false)

  useEffect(() => {
    fetchDashboard()
    fetchPropertyCheckups()
    fetchRecentPayments()
    fetchOverduePayments()
  }, [])

  const fetchDashboard = async () => {
    try {
      const response = await dashboardService.getLandlordDashboard()
      setStats(response.data)
      setError('')
    } catch (err) {
      console.error('Failed to load dashboard:', err)
      setError('Failed to load dashboard - please refresh the page')
      setStats(null)
    } finally {
      setLoading(false)
    }
  }

  const fetchPropertyCheckups = async () => {
    try {
      const response = await api.get('/checkups/landlord/properties')
      setCheckups(response.data)
    } catch (err) {
      console.error('Failed to fetch property checkups:', err)
    }
  }

  const fetchRecentPayments = async () => {
    try {
      const response = await api.get('/payments/landlord/history')
      setRecentPayments(response.data.slice(0, 5))
    } catch (err) {
      console.error('Failed to fetch payment history:', err)
    }
  }

  const fetchOverduePayments = async () => {
    try {
      const response = await api.get('/payments/landlord/overdue')
      setOverduePayments(response.data)
    } catch (err) {
      console.error('Failed to fetch overdue payments:', err)
    }
  }

  const fetchAiInsights = async () => {
    setShowAi(true)
    setAiLoading(true)
    setAiError('')
    try {
      const response = await aiService.getInsights()
      setAiInsights(response.data)
    } catch (err) {
      console.error('Failed to fetch AI insights:', err)
      setAiError(err.response?.data?.detail || 'Failed to generate insights. Please try again.')
      setAiInsights(null)
    } finally {
      setAiLoading(false)
    }
  }

  const getPaymentStatusBadgeColor = (status) => {
    switch (status) {
      case 'on_time':
        return '#10b981'
      case 'early':
        return '#06b6d4'
      case 'late':
        return '#ef4444'
      default:
        return '#6b7280'
    }
  }

  const getPaymentStatusLabel = (status) => {
    switch (status) {
      case 'on_time':
        return 'On Time'
      case 'early':
        return 'Early'
      case 'late':
        return 'Late'
      default:
        return status
    }
  }

  const formatDate = (dateString) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: '2-digit' })
  }

  if (loading) return <div className="loading"><div className="spinner"></div></div>

  return (
    <div className="container">
      <div style={{ marginBottom: '32px' }}>
        <h1 style={{ fontSize: '32px', fontWeight: '700', color: 'var(--text-dark)', marginBottom: '8px' }}>
          Welcome Back
        </h1>
        <p style={{ color: 'var(--text-light)', fontSize: '16px' }}>Here's your property management overview</p>
      </div>
      
      {error && <div className="alert" style={{ backgroundColor: '#dbeafe', borderLeft: '4px solid #3b82f6', color: '#1e40af', padding: '12px' }}>Info: Some data could not be loaded. The page will still function normally.</div>}
      
      <div className="dashboard-grid">
        <div className="stat-card">
          <h3>Total Properties</h3>
          <div className="value">{stats?.total_properties || 0}</div>
        </div>
        
        <div className="stat-card accent-success">
          <h3>Total Tenants</h3>
          <div className="value">{stats?.total_tenants || 0}</div>
        </div>
        
        <div className="stat-card accent-danger">
          <h3>Unpaid Rents</h3>
          <div className="value">${stats?.unpaid_rents?.toFixed(2) || '0.00'}</div>
        </div>
        
        <div className="stat-card accent-warning">
          <h3>Open Issues</h3>
          <div className="value">{stats?.open_issues || 0}</div>
        </div>
        
        <div className="stat-card accent-success">
          <h3>Total Collected</h3>
          <div className="value">${stats?.total_collected?.toFixed(2) || '0.00'}</div>
        </div>
        
        <div className="stat-card">
          <h3>Platform Commission</h3>
          <div className="value">${stats?.platform_commission?.toFixed(2) || '0.00'}</div>
        </div>
      </div>
      
      <div className="card">
        <h2>Quick Actions</h2>
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          <Link to="/properties" className="button">View Properties</Link>
          <Link to="/properties/new" className="button success">Add New Property</Link>
          <Link to="/issues" className="button" style={{ backgroundColor: '#f59e0b' }}>View Issues</Link>
          <Link to="/payment-history" className="button" style={{ backgroundColor: '#3b82f6' }}>Payment History</Link>
          <button className="button ai-insights-btn" onClick={fetchAiInsights} disabled={aiLoading}>
            {aiLoading ? 'Analyzing...' : '🤖 AI Insights'}
          </button>
        </div>
      </div>

      {showAi && (
        <AiInsightsPanel 
          insights={aiInsights} 
          onClose={() => setShowAi(false)}
          loading={aiLoading}
          error={aiError}
        />
      )}

      {recentPayments.length > 0 && (
        <div className="card">
          <h2>Recent Payments</h2>
          <p style={{ color: 'var(--text-light)', marginBottom: '16px', fontSize: '14px' }}>
            Latest rent payments received from your tenants
          </p>
          
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid #e5e7eb' }}>
                  <th style={{ padding: '12px', textAlign: 'left', fontWeight: '600' }}>Date</th>
                  <th style={{ padding: '12px', textAlign: 'left', fontWeight: '600' }}>Property</th>
                  <th style={{ padding: '12px', textAlign: 'left', fontWeight: '600' }}>Tenant</th>
                  <th style={{ padding: '12px', textAlign: 'left', fontWeight: '600' }}>Month</th>
                  <th style={{ padding: '12px', textAlign: 'left', fontWeight: '600' }}>Amount</th>
                  <th style={{ padding: '12px', textAlign: 'left', fontWeight: '600' }}>You Receive</th>
                  <th style={{ padding: '12px', textAlign: 'left', fontWeight: '600' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {recentPayments.map(payment => (
                  <tr key={payment.payment_id} style={{ borderBottom: '1px solid #f3f4f6' }}>
                    <td style={{ padding: '12px', color: 'var(--text-light)', fontSize: '13px' }}>
                      {formatDate(payment.payment_date)}
                    </td>
                    <td style={{ padding: '12px', fontWeight: '600' }}>
                      <Link to={`/properties/${payment.property_id}`} style={{ color: '#3b82f6', textDecoration: 'none' }}>
                        {payment.property_title}
                      </Link>
                    </td>
                    <td style={{ padding: '12px' }}>
                      <div style={{ fontWeight: '500', fontSize: '14px' }}>{payment.tenant_name}</div>
                      <div style={{ color: '#6b7280', fontSize: '12px' }}>{payment.tenant_email}</div>
                    </td>
                    <td style={{ padding: '12px', color: '#6b7280', fontSize: '13px' }}>
                      {payment.month}
                    </td>
                    <td style={{ padding: '12px', color: '#3b82f6', fontWeight: '600' }}>
                      ${payment.amount.toFixed(2)}
                    </td>
                    <td style={{ padding: '12px', color: '#10b981', fontWeight: '600' }}>
                      ${payment.landlord_amount.toFixed(2)}
                    </td>
                    <td style={{ padding: '12px' }}>
                      <span style={{
                        display: 'inline-block',
                        padding: '4px 8px',
                        borderRadius: '4px',
                        fontSize: '12px',
                        fontWeight: '600',
                        backgroundColor: getPaymentStatusBadgeColor(payment.payment_status) + '20',
                        color: getPaymentStatusBadgeColor(payment.payment_status)
                      }}>
                        {getPaymentStatusLabel(payment.payment_status)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div style={{ marginTop: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <p style={{ color: 'var(--text-light)', fontSize: '13px' }}>
              Showing {recentPayments.length} most recent payments
            </p>
            <Link to="/payment-history" style={{ color: '#3b82f6', fontSize: '14px', textDecoration: 'none', fontWeight: '500' }}>
              View All Payments →
            </Link>
          </div>
        </div>
      )}

      {checkups.length > 0 && (
        <div className="card">
          <h2>Recent Property Checkups from Tenants</h2>
          <p style={{ color: 'var(--text-light)', marginBottom: '16px', fontSize: '14px' }}>
            Confirmations that your properties are in good condition
          </p>
          
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid #e5e7eb' }}>
                  <th style={{ padding: '12px', textAlign: 'left', fontWeight: '600' }}>Property</th>
                  <th style={{ padding: '12px', textAlign: 'left', fontWeight: '600' }}>Tenant</th>
                  <th style={{ padding: '12px', textAlign: 'left', fontWeight: '600' }}>Month</th>
                  <th style={{ padding: '12px', textAlign: 'left', fontWeight: '600' }}>Condition</th>
                  <th style={{ padding: '12px', textAlign: 'left', fontWeight: '600' }}>Notes</th>
                </tr>
              </thead>
              <tbody>
                {checkups.slice(0, 10).map(checkup => (
                  <tr key={checkup.checkup_id} style={{ borderBottom: '1px solid #f3f4f6' }}>
                    <td style={{ padding: '12px', fontWeight: '600' }}>{checkup.property_title}</td>
                    <td style={{ padding: '12px' }}>
                      <div style={{ fontWeight: '500' }}>{checkup.tenant_name}</div>
                      <div style={{ color: '#6b7280', fontSize: '12px' }}>{checkup.tenant_email}</div>
                    </td>
                    <td style={{ padding: '12px', color: 'var(--text-light)' }}>{checkup.month}</td>
                    <td style={{ padding: '12px' }}>
                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        <span className="badge success">Clean</span>
                        <span className="badge success">Undamaged</span>
                        <span className="badge success">No Issues</span>
                      </div>
                    </td>
                    <td style={{ padding: '12px', color: 'var(--text-light)', fontSize: '13px' }}>
                      {checkup.notes || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {checkups.length > 10 && (
            <p style={{ color: 'var(--text-light)', marginTop: '16px', fontSize: '13px' }}>
              Showing 10 of {checkups.length} recent checkups
            </p>
          )}
        </div>
      )}

      {overduePayments.length > 0 && (
        <div style={{
          backgroundColor: '#fff',
          borderRadius: '12px',
          padding: '24px',
          marginTop: '24px',
          border: '2px solid #fca5a5'
        }}>
          <h2 style={{ marginBottom: '8px', fontSize: '20px', fontWeight: '700', color: '#dc2626' }}>
            Overdue Payments
          </h2>
          <p style={{ color: 'var(--text-light)', marginBottom: '24px', fontSize: '14px' }}>
            {new Set(overduePayments.map(p => p.tenant_email)).size} tenant{new Set(overduePayments.map(p => p.tenant_email)).size > 1 ? 's' : ''} with unpaid rent
          </p>
          
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid #f3f4f6', backgroundColor: '#f9fafb' }}>
                  <th style={{ padding: '12px', textAlign: 'left', fontWeight: '600', fontSize: '13px', color: 'var(--text-light)' }}>Property</th>
                  <th style={{ padding: '12px', textAlign: 'left', fontWeight: '600', fontSize: '13px', color: 'var(--text-light)' }}>Tenant</th>
                  <th style={{ padding: '12px', textAlign: 'left', fontWeight: '600', fontSize: '13px', color: 'var(--text-light)' }}>Month</th>
                  <th style={{ padding: '12px', textAlign: 'left', fontWeight: '600', fontSize: '13px', color: 'var(--text-light)' }}>Amount Due</th>
                  <th style={{ padding: '12px', textAlign: 'left', fontWeight: '600', fontSize: '13px', color: 'var(--text-light)' }}>Days Overdue</th>
                </tr>
              </thead>
              <tbody>
                {overduePayments.map((overdue, idx) => (
                  <tr key={idx} style={{ borderBottom: '1px solid #f3f4f6' }}>
                    <td style={{ padding: '12px', fontWeight: '600' }}>{overdue.property_title}</td>
                    <td style={{ padding: '12px' }}>
                      <div style={{ fontWeight: '500' }}>{overdue.tenant_name}</div>
                      <div style={{ color: '#6b7280', fontSize: '12px' }}>{overdue.tenant_email}</div>
                    </td>
                    <td style={{ padding: '12px', color: 'var(--text-light)' }}>{overdue.month}</td>
                    <td style={{ padding: '12px', fontWeight: '600', color: '#dc2626' }}>
                      ${overdue.amount.toFixed(2)}
                    </td>
                    <td style={{ padding: '12px' }}>
                      <span style={{
                        backgroundColor: overdue.days_overdue > 30 ? '#fee2e2' : '#fecaca',
                        color: overdue.days_overdue > 30 ? '#991b1b' : '#dc2626',
                        padding: '4px 12px',
                        borderRadius: '20px',
                        fontSize: '13px',
                        fontWeight: '600'
                      }}>
                        {overdue.days_overdue} days
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}

export default LandlordDashboard
