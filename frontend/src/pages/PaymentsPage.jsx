import React, { useState, useEffect } from 'react'
import api from '../services/api'
import { useAuthStore } from '../context/store'

export const PaymentsPage = () => {
  const [leases, setLeases] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedLease, setSelectedLease] = useState(null)
  const [currentMonth, setCurrentMonth] = useState(new Date().toISOString().slice(0, 7))
  const [showPaymentModal, setShowPaymentModal] = useState(false)
  const [paymentForm, setPaymentForm] = useState({
    cardNumber: '4111111111111111',
    cardHolder: '',
    expiryDate: '12/25',
    cvv: '123'
  })
  const [processingPayment, setProcessingPayment] = useState(false)
  const [paymentSuccess, setPaymentSuccess] = useState(null)
  const [declarationMissing, setDeclarationMissing] = useState(false)
  const { user } = useAuthStore()

  useEffect(() => {
    if (user?.role === 'tenant') {
      fetchLeases()
    }
  }, [user])

  const fetchLeases = async () => {
    try {
      setLoading(true)
      const response = await api.get('/properties/tenant/leases')
      setLeases(response.data)
      setError('')
    } catch (err) {
      setError('Failed to load leases')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const checkDeclaration = async (leaseId) => {
    try {
      const response = await api.get(`/checkups/property/${leaseId}/${currentMonth}`)
      return true
    } catch (err) {
      console.error('Failed to check property checkup:', err)
      return false
    }
  }

  const handlePayClick = async (lease) => {
    // Check if declaration exists for this month
    const hasDeclaration = await checkDeclaration(lease.lease_id)
    if (!hasDeclaration) {
      setDeclarationMissing(true)
      setSelectedLease(lease)
      return
    }
    
    setSelectedLease(lease)
    setPaymentForm({
      cardNumber: '4111111111111111',
      cardHolder: user?.first_name || '',
      expiryDate: '12/25',
      cvv: '123'
    })
    setShowPaymentModal(true)
    setDeclarationMissing(false)
  }

  const handlePaymentSubmit = async (e) => {
    e.preventDefault()
    setProcessingPayment(true)

    try {
      // Simulate card validation
      if (paymentForm.cardNumber.length !== 16 || paymentForm.cvv.length !== 3) {
        throw new Error('Invalid card details')
      }

      // Process payment
      const amount = selectedLease.monthly_rent
      const response = await api.post('/payments/', {
        lease_id: selectedLease.lease_id,
        amount: amount,
        month: currentMonth,
        payment_method: 'card',
        card_last_4: paymentForm.cardNumber.slice(-4)
      })

      setPaymentSuccess({
        amount: amount,
        propertyTitle: selectedLease.property_title,
        month: currentMonth,
        landlordReceives: amount * 0.85,
        commissionCharged: amount * 0.15
      })
      setShowPaymentModal(false)
      setSelectedLease(null)
      
      // Refresh leases after payment
      setTimeout(() => {
        fetchLeases()
        setPaymentSuccess(null)
      }, 3000)
    } catch (err) {
      setError(err.response?.data?.detail || err.message || 'Payment failed')
    } finally {
      setProcessingPayment(false)
    }
  }

  if (loading) return <div className="loading"><div className="spinner"></div></div>

  return (
    <div className="container">
      <div style={{ marginBottom: '32px' }}>
        <h1 style={{ fontSize: '32px', fontWeight: '700', color: '#1f2937', marginBottom: '8px' }}>
          💰 Rent Payments
        </h1>
        <p style={{ color: '#6b7280', fontSize: '14px' }}>Pay your monthly rent securely by card</p>
      </div>

      {error && <div className="alert error">❌ {error}</div>}
      {paymentSuccess && (
        <div className="alert success">
          ✅ Payment Successful! ${paymentSuccess.amount.toFixed(2)} processed for {paymentSuccess.propertyTitle}
        </div>
      )}

      <div className="card" style={{ marginBottom: '24px' }}>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center', marginBottom: '24px' }}>
          <label style={{ fontWeight: '600', color: '#1f2937' }}>Select Month:</label>
          <input
            type="month"
            value={currentMonth}
            onChange={(e) => setCurrentMonth(e.target.value)}
            style={{
              padding: '8px 12px',
              border: '1px solid #e5e7eb',
              borderRadius: '8px',
              backgroundColor: 'white',
              fontWeight: '500',
              cursor: 'pointer'
            }}
          />
        </div>

        {leases.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px' }}>
            <p style={{ color: '#6b7280', marginBottom: '12px' }}>No active leases found</p>
          </div>
        ) : (
          <div className="table-responsive">
            <table>
              <thead>
                <tr>
                  <th>📍 Property</th>
                  <th>💵 Monthly Rent</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {leases.map(lease => (
                  <tr key={lease.lease_id}>
                    <td style={{ fontWeight: '600' }}>{lease.property_title}</td>
                    <td style={{ fontWeight: '600', color: '#6366f1' }}>${lease.monthly_rent.toFixed(2)}</td>
                    <td>
                      <span className="badge success">Active Lease</span>
                    </td>
                    <td>
                      <button
                        onClick={() => handlePayClick(lease)}
                        className="button success"
                        style={{ padding: '8px 16px', fontSize: '14px' }}
                      >
                        Pay Rent
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Payment Modal */}
      {showPaymentModal && selectedLease && (
        <div className="modal open">
          <div className="modal-content" style={{ maxWidth: '600px' }}>
            <h2 style={{ marginBottom: '24px', fontSize: '24px', fontWeight: '700' }}>
              💳 Payment Details
            </h2>

            <div style={{
              backgroundColor: '#f0f4ff',
              padding: '16px',
              borderRadius: '8px',
              marginBottom: '24px',
              borderLeft: '4px solid #6366f1'
            }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '12px' }}>
                <div>
                  <p style={{ color: '#6b7280', fontSize: '12px', marginBottom: '4px' }}>PROPERTY</p>
                  <p style={{ fontWeight: '700', fontSize: '16px' }}>{selectedLease.property_title}</p>
                </div>
                <div>
                  <p style={{ color: '#6b7280', fontSize: '12px', marginBottom: '4px' }}>PAYMENT MONTH</p>
                  <p style={{ fontWeight: '700', fontSize: '16px' }}>{currentMonth}</p>
                </div>
              </div>
            </div>

            {/* Payment Breakdown */}
            <div style={{
              backgroundColor: '#f9fafb',
              padding: '16px',
              borderRadius: '8px',
              marginBottom: '24px'
            }}>
              <h3 style={{ fontSize: '14px', fontWeight: '700', marginBottom: '12px', color: '#1f2937' }}>
                Payment Breakdown
              </h3>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span style={{ color: '#6b7280' }}>Monthly Rent</span>
                <span style={{ fontWeight: '600' }}>${selectedLease.monthly_rent.toFixed(2)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span style={{ color: '#6b7280' }}>Platform Commission (15%)</span>
                <span style={{ fontWeight: '600', color: '#f59e0b' }}>${(selectedLease.monthly_rent * 0.15).toFixed(2)}</span>
              </div>
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                paddingTop: '12px',
                borderTop: '2px solid #e5e7eb',
                marginBottom: '8px'
              }}>
                <span style={{ fontWeight: '700', color: '#1f2937' }}>Landlord Receives</span>
                <span style={{ fontWeight: '700', color: '#10b981', fontSize: '16px' }}>
                  ${(selectedLease.monthly_rent * 0.85).toFixed(2)}
                </span>
              </div>
            </div>

            {/* Card Form */}
            <form onSubmit={handlePaymentSubmit} style={{ marginBottom: '24px' }}>
              <div className="form-group">
                <label>💳 Card Number</label>
                <input
                  type="text"
                  value={paymentForm.cardNumber}
                  onChange={(e) => setPaymentForm({ ...paymentForm, cardNumber: e.target.value.replace(/\D/g, '').slice(0, 16) })}
                  placeholder="4111 1111 1111 1111"
                  maxLength="16"
                  disabled={processingPayment}
                />
              </div>

              <div className="form-group">
                <label>Name on Card</label>
                <input
                  type="text"
                  value={paymentForm.cardHolder}
                  onChange={(e) => setPaymentForm({ ...paymentForm, cardHolder: e.target.value })}
                  placeholder="John Doe"
                  disabled={processingPayment}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div className="form-group">
                  <label>Expiry Date</label>
                  <input
                    type="text"
                    value={paymentForm.expiryDate}
                    onChange={(e) => setPaymentForm({ ...paymentForm, expiryDate: e.target.value })}
                    placeholder="MM/YY"
                    disabled={processingPayment}
                  />
                </div>

                <div className="form-group">
                  <label>CVV</label>
                  <input
                    type="text"
                    value={paymentForm.cvv}
                    onChange={(e) => setPaymentForm({ ...paymentForm, cvv: e.target.value.replace(/\D/g, '').slice(0, 3) })}
                    placeholder="123"
                    maxLength="3"
                    disabled={processingPayment}
                  />
                </div>
              </div>

              <div style={{
                backgroundColor: '#dbeafe',
                padding: '12px',
                borderRadius: '8px',
                fontSize: '13px',
                color: '#1e40af',
                marginBottom: '16px'
              }}>
                ℹ️ Demo Mode: Use test card 4111111111111111 (any expiry and CVV)
              </div>

              <button
                type="submit"
                className="button success"
                disabled={processingPayment}
                style={{ width: '100%', padding: '12px', fontSize: '16px', fontWeight: '600' }}
              >
                {processingPayment ? '⏳ Processing...' : '✅ Confirm Payment'}
              </button>
            </form>

            <button
              onClick={() => {
                setShowPaymentModal(false)
                setSelectedLease(null)
              }}
              className="button secondary"
              style={{ width: '100%', padding: '12px', fontSize: '14px' }}
              disabled={processingPayment}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Checkup Missing Modal */}
      {declarationMissing && selectedLease && (
        <div className="modal open">
          <div className="modal-content" style={{ maxWidth: '500px', textAlign: 'center' }}>
            <div style={{ fontSize: '48px', marginBottom: '16px' }}>Information</div>
            <h2 style={{ marginBottom: '12px', fontSize: '24px', fontWeight: '700' }}>
              Property Checkup Required
            </h2>
            <p style={{ color: '#6b7280', marginBottom: '24px' }}>
              You must complete the property checkup for {currentMonth} before making a payment. This confirms the property is in good condition.
            </p>
            <div style={{
              backgroundColor: '#f0f4ff',
              padding: '16px',
              borderRadius: '8px',
              marginBottom: '24px',
              fontSize: '14px',
              color: '#4338ca'
            }}>
              <strong>Property:</strong> {selectedLease.property_title}<br/>
              <strong>Month:</strong> {currentMonth}
            </div>
            <button
              onClick={() => window.location.href = '/property-checkup'}
              className="button success"
              style={{ width: '100%', padding: '12px', fontWeight: '600' }}
            >
              Complete Property Checkup
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default PaymentsPage
