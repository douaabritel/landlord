import React, { useState, useEffect } from 'react'
import api from '../services/api'
import { useAuthStore } from '../context/store'
import { Link } from 'react-router-dom'

export const PaymentHistoryPage = () => {
  const [payments, setPayments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filterMonth, setFilterMonth] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const { user } = useAuthStore()

  useEffect(() => {
    if (user?.role === 'landlord') {
      fetchPaymentHistory()
    }
  }, [user])

  const fetchPaymentHistory = async () => {
    try {
      setLoading(true)
      const response = await api.get('/payments/landlord/history')
      setPayments(response.data)
      setError('')
    } catch (err) {
      setError('Failed to load payment history')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const getPaymentStatusColor = (status) => {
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

  const filteredPayments = payments.filter(payment => {
    if (filterMonth && !payment.month.includes(filterMonth)) return false
    if (filterStatus && payment.payment_status !== filterStatus) return false
    return true
  })

  const totalCollected = filteredPayments.reduce((sum, p) => sum + p.landlord_amount, 0)
  const totalCommission = filteredPayments.reduce((sum, p) => sum + p.commission_amount, 0)

  const formatDate = (dateString) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
  }

  if (loading) {
    return (
      <div style={{ padding: '24px', textAlign: 'center' }}>
        <p>Loading payment history...</p>
      </div>
    )
  }

  return (
    <div style={{ padding: '24px', maxWidth: '1400px', margin: '0 auto' }}>
      <div style={{ marginBottom: '32px' }}>
        <h1 style={{ fontSize: '32px', fontWeight: '700', marginBottom: '8px' }}>
          Payment History
        </h1>
        <p style={{ color: '#6b7280' }}>Track all rent payments from your tenants</p>
      </div>

      {error && (
        <div className="alert danger" style={{ marginBottom: '24px' }}>
          {error}
        </div>
      )}

      {/* Summary Stats */}
      {filteredPayments.length > 0 && (
        <div className="dashboard-grid" style={{ marginBottom: '24px' }}>
          <div className="stat-card accent-success">
            <h3>Total Collected</h3>
            <div className="value">${totalCollected.toFixed(2)}</div>
          </div>
          <div className="stat-card">
            <h3>Platform Commission</h3>
            <div className="value">${totalCommission.toFixed(2)}</div>
          </div>
          <div className="stat-card accent-info">
            <h3>Total Payments</h3>
            <div className="value">{filteredPayments.length}</div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="card" style={{ marginBottom: '24px' }}>
        <h2 style={{ marginBottom: '16px', fontSize: '20px', fontWeight: '700' }}>Filters</h2>
        <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: '200px' }}>
            <label style={{ display: 'block', fontWeight: '600', marginBottom: '8px', fontSize: '14px' }}>
              Month
            </label>
            <input
              type="text"
              placeholder="Filter by month (e.g., 2026-04)"
              value={filterMonth}
              onChange={(e) => setFilterMonth(e.target.value)}
              style={{
                width: '100%',
                padding: '10px',
                border: '1px solid #d1d5db',
                borderRadius: '8px',
                fontSize: '14px'
              }}
            />
          </div>
          <div style={{ flex: 1, minWidth: '200px' }}>
            <label style={{ display: 'block', fontWeight: '600', marginBottom: '8px', fontSize: '14px' }}>
              Payment Status
            </label>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              style={{
                width: '100%',
                padding: '10px',
                border: '1px solid #d1d5db',
                borderRadius: '8px',
                fontSize: '14px',
                backgroundColor: '#fff'
              }}
            >
              <option value="">All Statuses</option>
              <option value="on_time">On Time</option>
              <option value="early">Early</option>
              <option value="late">Late</option>
            </select>
          </div>
          <div style={{ flex: 1, minWidth: '200px', display: 'flex', alignItems: 'flex-end' }}>
            <button
              onClick={() => {
                setFilterMonth('')
                setFilterStatus('')
              }}
              className="button secondary"
              style={{ width: '100%', padding: '10px' }}
            >
              Clear Filters
            </button>
          </div>
        </div>
      </div>

      {/* Payments Table */}
      <div className="card">
        {filteredPayments.length === 0 ? (
          <div className="alert info">
            No payments found. Try adjusting your filters.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid #e5e7eb' }}>
                  <th style={{ padding: '12px', textAlign: 'left', fontWeight: '600' }}>Date</th>
                  <th style={{ padding: '12px', textAlign: 'left', fontWeight: '600' }}>Property</th>
                  <th style={{ padding: '12px', textAlign: 'left', fontWeight: '600' }}>Tenant</th>
                  <th style={{ padding: '12px', textAlign: 'left', fontWeight: '600' }}>Month</th>
                  <th style={{ padding: '12px', textAlign: 'right', fontWeight: '600' }}>Amount Paid</th>
                  <th style={{ padding: '12px', textAlign: 'right', fontWeight: '600' }}>You Receive</th>
                  <th style={{ padding: '12px', textAlign: 'center', fontWeight: '600' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredPayments.map(payment => (
                  <tr key={payment.payment_id} style={{ borderBottom: '1px solid #f3f4f6' }}>
                    <td style={{ padding: '12px', fontSize: '14px', color: '#6b7280' }}>
                      {formatDate(payment.payment_date)}
                    </td>
                    <td style={{ padding: '12px', fontWeight: '600' }}>
                      <Link
                        to={`/properties/${payment.property_id}`}
                        style={{ color: '#6366f1', textDecoration: 'none' }}
                      >
                        {payment.property_title}
                      </Link>
                    </td>
                    <td style={{ padding: '12px' }}>
                      <div style={{ fontWeight: '500' }}>{payment.tenant_name}</div>
                      <div style={{ fontSize: '12px', color: '#6b7280' }}>{payment.tenant_email}</div>
                    </td>
                    <td style={{ padding: '12px', color: '#6b7280' }}>{payment.month}</td>
                    <td style={{ padding: '12px', textAlign: 'right', fontWeight: '600', color: '#6366f1' }}>
                      ${payment.amount.toFixed(2)}
                    </td>
                    <td style={{ padding: '12px', textAlign: 'right', fontWeight: '600', color: '#10b981' }}>
                      ${payment.landlord_amount.toFixed(2)}
                    </td>
                    <td style={{ padding: '12px', textAlign: 'center' }}>
                      <span
                        className="badge"
                        style={{
                          backgroundColor: getPaymentStatusColor(payment.payment_status),
                          color: '#fff',
                          display: 'inline-block',
                          padding: '6px 12px',
                          borderRadius: '6px',
                          fontSize: '12px',
                          fontWeight: '600'
                        }}
                      >
                        {getPaymentStatusLabel(payment.payment_status)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {filteredPayments.length > 0 && (
          <div style={{ marginTop: '16px', padding: '16px', backgroundColor: '#f9fafb', borderRadius: '8px', fontSize: '14px', color: '#6b7280' }}>
            Showing {filteredPayments.length} of {payments.length} total payments
          </div>
        )}
      </div>

      {/* Back Link */}
      <div style={{ marginTop: '24px' }}>
        <Link to="/dashboard" className="button secondary">
          Back to Dashboard
        </Link>
      </div>
    </div>
  )
}
