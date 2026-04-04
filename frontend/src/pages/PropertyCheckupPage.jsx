import React, { useState, useEffect } from 'react'
import api from '../services/api'
import { useAuthStore } from '../context/store'

export const PropertyCheckupPage = () => {
  const [leases, setLeases] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedLease, setSelectedLease] = useState(null)
  const [currentMonth, setCurrentMonth] = useState(new Date().toISOString().slice(0, 7))
  const [showCheckupForm, setShowCheckupForm] = useState(false)
  const [checkupForm, setCheckupForm] = useState({
    isClean: true,
    isUndamaged: true,
    noDamage: true,
    notes: '',
    acknowledgement: false
  })
  const [submittingCheckup, setSubmittingCheckup] = useState(false)
  const [checkupSuccess, setCheckupSuccess] = useState(null)
  const [existingCheckups, setExistingCheckups] = useState({})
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
      
      // Check which months have checkups
      const checkups = {}
      for (const lease of response.data) {
        try {
          const checkupRes = await api.get(`/checkups/property/${lease.lease_id}/${currentMonth}`)
          checkups[lease.lease_id] = true
        } catch (err) {
          checkups[lease.lease_id] = false
        }
      }
      setExistingCheckups(checkups)
      setError('')
    } catch (err) {
      setError('Failed to load leases')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const handleStartCheckup = (lease) => {
    setSelectedLease(lease)
    setCheckupForm({
      isClean: true,
      isUndamaged: true,
      noDamage: true,
      notes: '',
      acknowledgement: false
    })
    setShowCheckupForm(true)
    setCheckupSuccess(null)
  }

  const handleCheckupSubmit = async (e) => {
    e.preventDefault()
    
    if (!checkupForm.acknowledgement) {
      alert('Please confirm that the property is in good condition')
      return
    }

    setSubmittingCheckup(true)

    try {
      const response = await api.post('/checkups/property', {
        property_id: selectedLease.property_id,
        lease_id: selectedLease.lease_id,
        month: currentMonth,
        is_clean: checkupForm.isClean,
        is_undamaged: checkupForm.isUndamaged,
        no_damage: checkupForm.noDamage,
        notes: checkupForm.notes,
        acknowledgement: checkupForm.acknowledgement
      })

      setCheckupSuccess({
        propertyTitle: selectedLease.property_title,
        month: currentMonth,
        notes: checkupForm.notes
      })

      // Update checkup status
      setExistingCheckups({
        ...existingCheckups,
        [selectedLease.lease_id]: true
      })

      // Close form after 2 seconds
      setTimeout(() => {
        setShowCheckupForm(false)
      }, 2000)
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to submit property checkup')
      console.error(err)
    } finally {
      setSubmittingCheckup(false)
    }
  }

  if (loading) {
    return (
      <div style={{ padding: '24px', textAlign: 'center' }}>
        <p>Loading leases...</p>
      </div>
    )
  }

  return (
    <div style={{ padding: '24px', maxWidth: '1200px', margin: '0 auto' }}>
      <h1 style={{ marginBottom: '24px', fontSize: '32px', fontWeight: '700' }}>Property Checkup</h1>
      
      <p style={{ color: '#6b7280', marginBottom: '24px', lineHeight: '1.6' }}>
        Complete a property checkup to confirm the condition of your rental property. This must be done before you can pay rent for the month.
      </p>

      {error && (
        <div className="alert danger" style={{ marginBottom: '24px' }}>
          {error}
        </div>
      )}

      {leases.length === 0 ? (
        <div className="alert info" style={{ marginBottom: '24px' }}>
          No active leases found. You'll be able to submit property checkups once you have an active lease.
        </div>
      ) : (
        <div className="card" style={{ marginBottom: '24px' }}>
          <h2 style={{ marginBottom: '16px', fontSize: '20px', fontWeight: '700' }}>Your Properties</h2>
          
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid #e5e7eb' }}>
                  <th style={{ padding: '12px', textAlign: 'left', fontWeight: '600' }}>Property</th>
                  <th style={{ padding: '12px', textAlign: 'left', fontWeight: '600' }}>Address</th>
                  <th style={{ padding: '12px', textAlign: 'left', fontWeight: '600' }}>Status ({currentMonth})</th>
                  <th style={{ padding: '12px', textAlign: 'left', fontWeight: '600' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {leases.map(lease => {
                  const hasCheckup = existingCheckups[lease.lease_id]
                  return (
                    <tr key={lease.lease_id} style={{ borderBottom: '1px solid #f3f4f6' }}>
                      <td style={{ padding: '12px', fontWeight: '600' }}>{lease.property_title}</td>
                      <td style={{ padding: '12px', color: '#6b7280' }}>
                        {lease.property_address}, {lease.property_city}
                      </td>
                      <td style={{ padding: '12px' }}>
                        {hasCheckup ? (
                          <span className="badge success">Completed</span>
                        ) : (
                          <span className="badge warning">Pending</span>
                        )}
                      </td>
                      <td style={{ padding: '12px' }}>
                        {hasCheckup ? (
                          <button
                            disabled
                            className="button"
                            style={{
                              padding: '8px 16px',
                              fontSize: '14px',
                              opacity: 0.5,
                              cursor: 'not-allowed'
                            }}
                          >
                            Completed
                          </button>
                        ) : (
                          <button
                            onClick={() => handleStartCheckup(lease)}
                            className="button primary"
                            style={{ padding: '8px 16px', fontSize: '14px' }}
                          >
                            Start Checkup
                          </button>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Checkup Form Modal */}
      {showCheckupForm && selectedLease && (
        <div className="modal open">
          <div className="modal-content" style={{ maxWidth: '600px' }}>
            <h2 style={{ marginBottom: '24px', fontSize: '24px', fontWeight: '700' }}>
              Property Checkup Form
            </h2>

            {checkupSuccess ? (
              <div style={{
                backgroundColor: '#ecfdf5',
                border: '1px solid #86efac',
                borderRadius: '8px',
                padding: '16px',
                marginBottom: '24px',
                textAlign: 'center'
              }}>
                <p style={{ color: '#059669', fontWeight: '600', marginBottom: '8px' }}>
                  Property checkup submitted successfully!
                </p>
                <p style={{ color: '#6b7280', fontSize: '14px' }}>
                  You can now proceed to pay rent for {checkupSuccess.month}
                </p>
              </div>
            ) : (
              <form onSubmit={handleCheckupSubmit}>
                <div style={{ marginBottom: '20px' }}>
                  <h3 style={{ fontSize: '16px', fontWeight: '600', marginBottom: '12px' }}>
                    Property: {selectedLease.property_title}
                  </h3>
                  <p style={{ color: '#6b7280', fontSize: '14px', marginBottom: '4px' }}>
                    Address: {selectedLease.property_address}, {selectedLease.property_city}
                  </p>
                  <p style={{ color: '#6b7280', fontSize: '14px' }}>
                    Month: {currentMonth}
                  </p>
                </div>

                <div style={{
                  backgroundColor: '#f0f4ff',
                  border: '1px solid #c7d2fe',
                  borderRadius: '8px',
                  padding: '16px',
                  marginBottom: '20px'
                }}>
                  <p style={{ fontSize: '14px', color: '#4338ca', lineHeight: '1.6' }}>
                    Please confirm the following conditions for the property:
                  </p>
                </div>

                {/* Checkup Items */}
                <div style={{ marginBottom: '20px' }}>
                  <div style={{ marginBottom: '16px' }}>
                    <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={checkupForm.isClean}
                        onChange={(e) => setCheckupForm({ ...checkupForm, isClean: e.target.checked })}
                        style={{ marginRight: '12px', width: '18px', height: '18px', cursor: 'pointer' }}
                      />
                      <span style={{ fontWeight: '500' }}>Property is clean and well-maintained</span>
                    </label>
                  </div>

                  <div style={{ marginBottom: '16px' }}>
                    <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={checkupForm.isUndamaged}
                        onChange={(e) => setCheckupForm({ ...checkupForm, isUndamaged: e.target.checked })}
                        style={{ marginRight: '12px', width: '18px', height: '18px', cursor: 'pointer' }}
                      />
                      <span style={{ fontWeight: '500' }}>No damage to property or appliances</span>
                    </label>
                  </div>

                  <div style={{ marginBottom: '16px' }}>
                    <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={checkupForm.noDamage}
                        onChange={(e) => setCheckupForm({ ...checkupForm, noDamage: e.target.checked })}
                        style={{ marginRight: '12px', width: '18px', height: '18px', cursor: 'pointer' }}
                      />
                      <span style={{ fontWeight: '500' }}>No maintenance issues requiring attention</span>
                    </label>
                  </div>
                </div>

                {/* Notes */}
                <div style={{ marginBottom: '20px' }}>
                  <label style={{ display: 'block', fontWeight: '600', marginBottom: '8px' }}>
                    Additional Notes (Optional)
                  </label>
                  <textarea
                    value={checkupForm.notes}
                    onChange={(e) => setCheckupForm({ ...checkupForm, notes: e.target.value })}
                    placeholder="Add any comments about the property condition..."
                    style={{
                      width: '100%',
                      padding: '12px',
                      border: '1px solid #d1d5db',
                      borderRadius: '8px',
                      fontFamily: 'inherit',
                      fontSize: '14px',
                      minHeight: '100px',
                      resize: 'vertical'
                    }}
                  />
                </div>

                {/* Acknowledgement */}
                <div style={{
                  backgroundColor: '#fef3c7',
                  border: '1px solid #fcd34d',
                  borderRadius: '8px',
                  padding: '16px',
                  marginBottom: '20px'
                }}>
                  <label style={{ display: 'flex', alignItems: 'flex-start', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={checkupForm.acknowledgement}
                      onChange={(e) => setCheckupForm({ ...checkupForm, acknowledgement: e.target.checked })}
                      style={{
                        marginRight: '12px',
                        marginTop: '2px',
                        width: '18px',
                        height: '18px',
                        cursor: 'pointer',
                        flexShrink: 0
                      }}
                    />
                    <span style={{ fontSize: '14px', color: '#92400e', lineHeight: '1.5' }}>
                      I hereby confirm that I have inspected the property and certify that it is in good condition as described above. Any issues will be reported separately through the maintenance request system.
                    </span>
                  </label>
                </div>

                {/* Buttons */}
                <div style={{ display: 'flex', gap: '12px' }}>
                  <button
                    type="button"
                    onClick={() => setShowCheckupForm(false)}
                    className="button secondary"
                    style={{ flex: 1, padding: '12px' }}
                    disabled={submittingCheckup}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="button success"
                    style={{ flex: 1, padding: '12px' }}
                    disabled={submittingCheckup || !checkupForm.acknowledgement}
                  >
                    {submittingCheckup ? 'Submitting...' : 'Submit Checkup'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
