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
      <h1>Tenant Dashboard</h1>
      
      {error && <div className="alert error">{error}</div>}
      
      {!stats?.declared_this_month && (
        <div className="alert warning">
          <strong>⚠️ Important:</strong> You must complete the monthly declaration before paying rent.
          <Link to="/my-properties" style={{ marginLeft: '10px' }}>Go to properties</Link>
        </div>
      )}
      
      <div className="dashboard-grid">
        <div className="stat-card">
          <h3>Active Leases</h3>
          <div className="value">{stats?.active_leases || 0}</div>
        </div>
        
        <div className="stat-card">
          <h3>Monthly Declaration</h3>
          <div className="value">
            {stats?.declared_this_month ? '✓ Completed' : '⚠️ Pending'}
          </div>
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
                    <td>{payment.property_title}</td>
                    <td>${payment.amount.toFixed(2)}</td>
                    <td>{payment.month}</td>
                    <td>
                      <Link to={`/my-properties/${payment.lease_id}`} className="button" style={{ fontSize: '12px', padding: '5px 10px' }}>
                        Pay Rent
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      
      <div className="card">
        <h2>Quick Actions</h2>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <Link to="/my-properties" className="button">My Properties</Link>
          <Link to="/my-issues" className="button">Report Issue</Link>
          <Link to="/notifications" className="button">Notifications</Link>
        </div>
      </div>
    </div>
  )
}

export default TenantDashboard
