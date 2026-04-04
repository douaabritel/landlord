import React from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuthStore } from '../context/store'

export const Navbar = () => {
  const { isAuthenticated, user, logout } = useAuthStore()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <div className="navbar">
      <h1>
        <Link to="/" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '8px' }}>
          PropertyHub
        </Link>
      </h1>
      
      {isAuthenticated ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <span style={{ fontSize: '14px', fontWeight: '500', color: '#6b7280' }}>
            {user?.role === 'landlord' ? '👨‍💼' : '👤'} {user?.first_name || user?.email}
          </span>
          <button 
            onClick={handleLogout}
            className="button"
            style={{ padding: '8px 16px', fontSize: '14px', margin: '0' }}
          >
            Logout
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', gap: '12px' }}>
          <Link to="/login" className="button secondary">Login</Link>
          <Link to="/signup" className="button">Sign Up</Link>
        </div>
      )}
    </div>
  )
}

export default Navbar
