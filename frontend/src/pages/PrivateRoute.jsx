import React from 'react'
import { Navigate } from 'react-router-dom'
import { useAuthStore } from '../context/store'

export const PrivateRoute = ({ children, requiredRole }) => {
  const { isAuthenticated, user } = useAuthStore()

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  if (requiredRole && user?.role !== requiredRole) {
    return <Navigate to="/" replace />
  }

  return children
}

export default PrivateRoute
