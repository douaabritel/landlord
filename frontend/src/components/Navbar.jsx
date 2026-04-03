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
        <Link to="/" style={{ color: 'white', textDecoration: 'none' }}>
          🏠 Property Management
        </Link>
      </h1>
      
      {isAuthenticated ? (
        <div>
          <span style={{ marginRight: '20px' }}>
            {user?.role === 'landlord' ? '👨‍💼 Landlord' : '👤 Tenant'} - {user?.email}
          </span>
          <button onClick={handleLogout} style={{ cursor: 'pointer' }}>Logout</button>
        </div>
      ) : (
        <div>
          <Link to="/login" style={{ marginRight: '10px' }}>Login</Link>
          <Link to="/signup">Sign Up</Link>
        </div>
      )}
    </div>
  )
}

export default Navbar
