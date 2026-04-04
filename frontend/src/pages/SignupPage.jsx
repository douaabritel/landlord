import React, { useState, useEffect } from 'react'
import { useNavigate, Link, useSearchParams } from 'react-router-dom'
import { authService, invitationService, propertyService } from '../services'
import { useAuthStore } from '../context/store'
import TermsModal from '../components/TermsModal'

export const SignupPage = () => {
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    email: '',
    phone_number: '',
    password: '',
    role: 'tenant',
    cin: '',
  })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [invitationInfo, setInvitationInfo] = useState(null)
  const [loadingInvitation, setLoadingInvitation] = useState(false)
  const [showTermsModal, setShowTermsModal] = useState(false)
  const [termsAccepted, setTermsAccepted] = useState(false)
  const [pendingSubmit, setPendingSubmit] = useState(false)
  const navigate = useNavigate()
  const { setUser, setToken } = useAuthStore()
  const [searchParams] = useSearchParams()

  useEffect(() => {
    // Check if there's an invitation token
    const token = searchParams.get('token')
    if (token) {
      loadInvitation(token)
    }
  }, [searchParams])

  const loadInvitation = async (token) => {
    setLoadingInvitation(true)
    try {
      const response = await invitationService.getInvitation(token)
      setInvitationInfo(response.data)
      // Pre-fill email from invitation
      setFormData(prev => ({
        ...prev,
        email: response.data.email || '',
        role: 'tenant', // Invitations are always for tenants
      }))
    } catch (err) {
      setError('Invalid or expired invitation link')
    } finally {
      setLoadingInvitation(false)
    }
  }

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    
    // Show terms modal if not accepted yet
    if (!termsAccepted) {
      setShowTermsModal(true)
      setPendingSubmit(true)
      return
    }
    
    setLoading(true)

    try {
      console.log('=== SIGNUP START ===')
      console.log('Signing up with:', { email: formData.email, role: formData.role })
      
      let response
      
      // If there's an invitation token, use the signup-with-invite endpoint
      if (invitationInfo && searchParams.get('token')) {
        console.log('=== SIGNUP WITH INVITE ===')
        response = await authService.signupWithInvite({
          token: searchParams.get('token'),
          first_name: formData.first_name,
          last_name: formData.last_name,
          email: formData.email,
          phone_number: formData.phone_number,
          password: formData.password,
        })
        console.log('✅ Signup with invite successful:', response.status)
      } else {
        // Regular signup, then login
        const signupRes = await authService.signup(formData)
        console.log('✅ Signup successful:', signupRes.status, signupRes.data)
        
        console.log('=== LOGIN START ===')
        response = await authService.login({
          email: formData.email,
          password: formData.password,
        })
        console.log('✅ Login successful:', response.status)
      }
      
      console.log('Response data:', response.data)
      const { access_token, user_id, role } = response.data
      
      if (!access_token || !user_id) {
        throw new Error('Missing token or user_id in response')
      }
      
      setToken(access_token)
      setUser({ id: user_id, email: formData.email, role })
      console.log('✅ Token and user set')
      
      const destination = role === 'tenant' ? '/tenant-dashboard' : '/dashboard'
      console.log('=== REDIRECTING TO:', destination)
      navigate(destination)
      
    } catch (err) {
      console.error('❌ ERROR:', err)
      console.error('Error response:', err.response)
      console.error('Error data:', err.response?.data)
      const errorMsg = err.response?.data?.detail || err.message || 'Signup failed'
      console.error('Final error message:', errorMsg)
      setError(errorMsg)
    } finally {
      setLoading(false)
    }
  }

  const handleTermsAccept = () => {
    setTermsAccepted(true)
    setShowTermsModal(false)
    setPendingSubmit(false)
    // Automatically submit if form was pending
    if (pendingSubmit) {
      handleSubmit({ preventDefault: () => {} })
    }
  }

  const handleTermsDecline = () => {
    setShowTermsModal(false)
    setPendingSubmit(false)
    setError('You must accept the Terms and Conditions to continue.')
  }

  if (loadingInvitation) {
    return (
      <div className="auth-container">
        <div className="card">
          <div className="loading"><div className="spinner"></div></div>
          <p style={{ textAlign: 'center' }}>Loading invitation...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="auth-container">
      <div className="card">
        <h2>Sign Up</h2>
        
        {error && (
          <div className="alert error" style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
            <strong>ERROR:</strong> {error}
          </div>
        )}
        
        {invitationInfo && (
          <div className="alert success">
            You've been invited to join a property! Complete your account to get started.
          </div>
        )}
        
        {error && <div className="alert error">{error}</div>}
        
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>First Name</label>
            <input
              type="text"
              name="first_name"
              value={formData.first_name}
              onChange={handleChange}
              required
              disabled={loading}
            />
          </div>
          
          <div className="form-group">
            <label>Last Name</label>
            <input
              type="text"
              name="last_name"
              value={formData.last_name}
              onChange={handleChange}
              required
              disabled={loading}
            />
          </div>
          
          <div className="form-group">
            <label>Email</label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              required
              disabled={loading || invitationInfo}
            />
          </div>
          
          <div className="form-group">
            <label>Phone Number</label>
            <input
              type="tel"
              name="phone_number"
              value={formData.phone_number}
              onChange={handleChange}
              required
              disabled={loading}
            />
          </div>
          
          <div className="form-group">
            <label>Password</label>
            <input
              type="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              required
              disabled={loading}
            />
          </div>
          
          {!invitationInfo && (
            <div className="form-group">
              <label>Account Type</label>
              <select
                name="role"
                value={formData.role}
                onChange={handleChange}
                disabled={loading}
              >
                <option value="landlord">Landlord (Property Owner)</option>
                <option value="tenant" disabled>Tenant (Invitation Required)</option>
              </select>
              <small style={{ color: '#666', marginTop: '5px', display: 'block' }}>
                Tenants must be invited by a landlord to join. Use your invitation link to sign up as a tenant.
              </small>
            </div>
          )}
          
          {!invitationInfo && formData.role === 'landlord' && (
            <div className="form-group">
              <label>CIN/National ID (optional)</label>
              <input
                type="text"
                name="cin"
                value={formData.cin}
                onChange={handleChange}
                disabled={loading}
              />
            </div>
          )}
          
          <button type="submit" className="button" disabled={loading}>
            {loading ? 'Creating account...' : 'Sign Up'}
          </button>
        </form>
        
        <p style={{ marginTop: '20px', textAlign: 'center' }}>
          Already have an account? <Link to="/login">Login</Link>
        </p>
      </div>

      <TermsModal 
        isOpen={showTermsModal}
        userRole={formData.role}
        onAccept={handleTermsAccept}
        onDecline={handleTermsDecline}
      />
    </div>
  )
}

export default SignupPage
