import React, { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { authService } from '../services'
import { useAuthStore } from '../context/store'

export const LoginPage = () => {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()
  const { setUser, setToken } = useAuthStore()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const response = await authService.login({ email, password })
      const { access_token, user_id, role, first_name } = response.data
      
      setToken(access_token)
      setUser({ id: user_id, email, role, first_name })
      
      navigate(role === 'landlord' ? '/dashboard' : '/tenant-dashboard')
    } catch (err) {
      setError(err.response?.data?.detail || 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-container">
      <div style={{ textAlign: 'center', marginBottom: '32px' }}>
        <h2 style={{ fontSize: '28px', fontWeight: '700', marginBottom: '8px' }}>Welcome Back</h2>
        <p style={{ color: '#6b7280', fontSize: '14px' }}>Sign in to manage your properties</p>
      </div>

      {error && <div className="alert error">{error}</div>}
      
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>Email Address</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            required
            disabled={loading}
          />
        </div>
        
        <div className="form-group">
          <label>Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            required
            disabled={loading}
          />
        </div>
        
        <button 
          type="submit" 
          className="button" 
          disabled={loading}
          style={{ width: '100%', padding: '12px', fontSize: '16px', fontWeight: '600' }}
        >
          {loading ? 'Logging in...' : 'Sign In'}
        </button>
      </form>
      
      <p style={{ marginTop: '24px', textAlign: 'center', color: '#6b7280', fontSize: '14px' }}>
        Don't have an account? <Link to="/signup" style={{ color: '#6366f1', fontWeight: '600', textDecoration: 'none' }}>Create one</Link>
      </p>

      <div style={{ marginTop: '24px', padding: '16px', backgroundColor: '#f0f4ff', borderRadius: '8px', fontSize: '13px', color: '#4338ca' }}>
        <strong>Demo Credentials:</strong><br/>
        Landlord: landlord@example.com / password123<br/>
        Tenant: tenant@example.com / password123
      </div>
    </div>
  )
}

export default LoginPage
