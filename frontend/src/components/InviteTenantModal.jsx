import React, { useState } from 'react'
import { invitationService } from '../services'
import '../styles/InviteTenantModal.css'

export const InviteTenantModal = ({ propertyId, onClose, onSuccess }) => {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [inviteLink, setInviteLink] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const response = await invitationService.createInvitation({
        property_id: propertyId,
        email: email,
      })
      
      setSuccess(true)
      // Construct the invite link from the token if not provided by backend
      const link = response.data.invite_link || `/signup?token=${response.data.token}`
      setInviteLink(link)
    } catch (err) {
      console.error('Error creating invitation:', err)
      setError(err.response?.data?.detail || 'Failed to create invitation')
    } finally {
      setLoading(false)
    }
  }

  const copyToClipboard = () => {
    const fullLink = `${window.location.origin}${inviteLink}`
    navigator.clipboard.writeText(fullLink)
    alert('Invite link copied to clipboard!')
  }

  return (
    <div className="invite-modal-overlay" onClick={onClose}>
      <div className="invite-modal" onClick={(e) => e.stopPropagation()}>
        <div className="invite-modal-header">
          <h2>Invite Tenant to Property</h2>
          <button className="invite-close-btn" onClick={onClose}>×</button>
        </div>

        <div className="invite-modal-body">
          {success ? (
            <div className="invite-success-message">
              <div className="alert success">
                ✓ Invitation created successfully!
              </div>
              
              <div className="form-group">
                <label>Share this link with the tenant:</label>
                <div className="invite-link-box">
                  <code>{`${window.location.origin}${inviteLink}`}</code>
                  <button 
                    className="button secondary"
                    onClick={copyToClipboard}
                  >
                    Copy Link
                  </button>
                </div>
              </div>

              <p className="invite-info-text">
                The tenant can use this link to sign up and access the property.
              </p>

              <button 
                className="button primary"
                onClick={onClose}
              >
                Done
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              {error && <div className="alert error">{error}</div>}

              <div className="form-group">
                <label htmlFor="email">Tenant Email Address *</label>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="tenant@example.com"
                  required
                  disabled={loading}
                />
              </div>

              <div className="invite-form-actions">
                <button
                  type="button"
                  className="button secondary"
                  onClick={onClose}
                  disabled={loading}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="button primary"
                  disabled={loading || !email}
                >
                  {loading ? 'Creating...' : 'Create Invitation'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}

export default InviteTenantModal
