import React, { useState, useEffect } from 'react'
import { dashboardService } from '../services'
import api from '../services/api'
import { Link } from 'react-router-dom'

export const LandlordDashboard = () => {
  const [stats, setStats] = useState(null)
  const [checkups, setCheckups] = useState([])
  const [recentPayments, setRecentPayments] = useState([])
  const [overduePayments, setOverduePayments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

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
      // Get only the last 5 payments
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
        <h1 style={{ fontSize: '32px', fontWeight: '700', color: '#1f2937', marginBottom: '8px' }}>
          Welcome Back
        </h1>
        <p style={{ color: '#6b7280', fontSize: '16px' }}>Here's your property management overview</p>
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
        </div>
      </div>

      {recentPayments.length > 0 && (
        <div className="card">
          <h2>Recent Payments</h2>
          <p style={{ color: '#6b7280', marginBottom: '16px', fontSize: '14px' }}>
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
                    <td style={{ padding: '12px', color: '#6b7280', fontSize: '13px' }}>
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
            <p style={{ color: '#6b7280', fontSize: '13px' }}>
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
          <p style={{ color: '#6b7280', marginBottom: '16px', fontSize: '14px' }}>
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
                    <td style={{ padding: '12px', color: '#6b7280' }}>{checkup.month}</td>
                    <td style={{ padding: '12px' }}>
                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        <span className="badge success">Clean</span>
                        <span className="badge success">Undamaged</span>
                        <span className="badge success">No Issues</span>
                      </div>
                    </td>
                    <td style={{ padding: '12px', color: '#6b7280', fontSize: '13px' }}>
                      {checkup.notes || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {checkups.length > 10 && (
            <p style={{ color: '#6b7280', marginTop: '16px', fontSize: '13px' }}>
              Showing 10 of {checkups.length} recent checkups
            </p>
          )}
        </div>
      )}

      {/* Overdue Payments Section */}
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
          <p style={{ color: '#6b7280', marginBottom: '24px', fontSize: '14px' }}>
            {new Set(overduePayments.map(p => p.tenant_email)).size} tenant{new Set(overduePayments.map(p => p.tenant_email)).size > 1 ? 's' : ''} with unpaid rent
          </p>
          
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid #f3f4f6', backgroundColor: '#f9fafb' }}>
                  <th style={{ padding: '12px', textAlign: 'left', fontWeight: '600', fontSize: '13px', color: '#6b7280' }}>Property</th>
                  <th style={{ padding: '12px', textAlign: 'left', fontWeight: '600', fontSize: '13px', color: '#6b7280' }}>Tenant</th>
                  <th style={{ padding: '12px', textAlign: 'left', fontWeight: '600', fontSize: '13px', color: '#6b7280' }}>Month</th>
                  <th style={{ padding: '12px', textAlign: 'left', fontWeight: '600', fontSize: '13px', color: '#6b7280' }}>Amount Due</th>
                  <th style={{ padding: '12px', textAlign: 'left', fontWeight: '600', fontSize: '13px', color: '#6b7280' }}>Days Overdue</th>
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
                    <td style={{ padding: '12px', color: '#6b7280' }}>{overdue.month}</td>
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
