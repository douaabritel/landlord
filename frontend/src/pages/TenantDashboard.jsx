import React, { useState, useEffect } from 'react'
import { dashboardService } from '../services'
import { Link } from 'react-router-dom'

export const TenantDashboard = () => {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    fetchDashboard()
  }, [])

  const fetchDashboard = async () => {
    try {
      const response = await dashboardService.getTenantDashboard()
      setStats(response.data)
    } catch (err) {
      setError('Failed to load dashboard')
    } finally {
      setLoading(false)
    }
  }

  if (loading) return <div className="loading"><div className="spinner"></div></div>

  return (
    <div className="container">
      <div style={{ marginBottom: '32px' }}>
        <h1 style={{ fontSize: '32px', fontWeight: '700', color: '#f1f5f9', marginBottom: '8px' }}>
          Tenant Dashboard
        </h1>
        <p style={{ color: '#cbd5e1', fontSize: '14px' }}>Manage your rental properties and payments</p>
      </div>
      
      {error && <div className="alert error">{error}</div>}
      
      {!stats?.declared_this_month && (
        <div className="alert warning" style={{ marginBottom: '24px' }}>
          <strong>Important:</strong> You must complete the property checkup before paying rent.
          <Link to="/property-checkup" style={{ marginLeft: '12px', fontWeight: '600', textDecoration: 'none', color: '#2dd4bf' }}>Complete Checkup →</Link>
        </div>
      )}
      
      <div className="dashboard-grid">
        <div className="stat-card accent-success">
          <h3>Active Leases</h3>
          <div className="value">{stats?.active_leases || 0}</div>
        </div>
        
        <div className={`stat-card ${stats?.declared_this_month ? 'accent-success' : 'accent-warning'}`}>
          <h3>Property Checkup</h3>
          <div className="value" style={{ fontSize: '18px' }}>
            {stats?.declared_this_month ? 'Completed' : 'Pending'}
          </div>
        </div>
      </div>
      
      <div className="card">
        <h2>Quick Actions</h2>
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          <Link to="/property-checkup" className="button" style={{ backgroundColor: '#f59e0b' }}>
            Property Checkup
          </Link>
          <Link to="/payments" className="button success">
            Pay Rent
          </Link>
          <Link to="/my-issues" className="button" style={{ backgroundColor: '#3b82f6' }}>
            Report Issue
          </Link>
        </div>
      </div>
      
      {stats?.upcoming_payments?.length > 0 && (
        <div className="card">
          <h2>Upcoming Payments</h2>
          <div className="table-responsive">
            <table>
              <thead>
                <tr>
                  <th>Property</th>
                  <th>Amount</th>
                  <th>Month</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {stats.upcoming_payments.map((payment, idx) => (
                  <tr key={idx}>
                    <td style={{ fontWeight: '600', color: '#f1f5f9' }}>{payment.property_title}</td>
                    <td style={{ fontWeight: '600', color: '#2dd4bf' }}>${payment.amount.toFixed(2)}</td>
                    <td style={{ color: '#cbd5e1' }}>{payment.month}</td>
                    <td>
                      <Link to="/payments" className="button" style={{ fontSize: '12px', padding: '6px 12px', backgroundColor: '#10b981' }}>
                        Pay Now
                      </Link>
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

export default TenantDashboard
