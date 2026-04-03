import React, { useState, useEffect } from 'react'
import { dashboardService } from '../services'
import { Link } from 'react-router-dom'

export const LandlordDashboard = () => {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    fetchDashboard()
  }, [])

  const fetchDashboard = async () => {
    try {
      const response = await dashboardService.getLandlordDashboard()
      setStats(response.data)
    } catch (err) {
      setError('Failed to load dashboard')
    } finally {
      setLoading(false)
    }
  }

  if (loading) return <div className="loading"><div className="spinner"></div></div>

  return (
    <div className="container">
      <h1>Landlord Dashboard</h1>
      
      {error && <div className="alert error">{error}</div>}
      
      <div className="dashboard-grid">
        <div className="stat-card">
          <h3>Total Properties</h3>
          <div className="value">{stats?.total_properties || 0}</div>
        </div>
        
        <div className="stat-card">
          <h3>Total Tenants</h3>
          <div className="value">{stats?.total_tenants || 0}</div>
        </div>
        
        <div className="stat-card">
          <h3>Unpaid Rents</h3>
          <div className="value">${stats?.unpaid_rents?.toFixed(2) || '0.00'}</div>
        </div>
        
        <div className="stat-card">
          <h3>Open Issues</h3>
          <div className="value">{stats?.open_issues || 0}</div>
        </div>
        
        <div className="stat-card">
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
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <Link to="/properties" className="button">View Properties</Link>
          <Link to="/properties/new" className="button">Add New Property</Link>
          <Link to="/issues" className="button">View Issues</Link>
          <Link to="/payments" className="button">Payment History</Link>
        </div>
      </div>
    </div>
  )
}

export default LandlordDashboard
