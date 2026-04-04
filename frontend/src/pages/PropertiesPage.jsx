import React, { useState, useEffect } from 'react'
import { propertyService } from '../services'
import { Link } from 'react-router-dom'
import { useAuthStore } from '../context/store'

export const PropertiesPage = () => {
  const [properties, setProperties] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const { user } = useAuthStore()
  const isLandlord = user?.role === 'landlord'

  useEffect(() => {
    fetchProperties()
  }, [])

  const fetchProperties = async () => {
    try {
      const response = await propertyService.getProperties()
      setProperties(response.data)
    } catch (err) {
      setError('Failed to load properties')
    } finally {
      setLoading(false)
    }
  }

  const deleteProperty = async (id) => {
    if (!confirm('Are you sure you want to delete this property?')) return
    
    try {
      await propertyService.deleteProperty(id)
      setProperties(properties.filter(p => p.id !== id))
    } catch (err) {
      setError('Failed to delete property')
    }
  }

  if (loading) return <div className="loading"><div className="spinner"></div></div>

  return (
    <div className="container">
      <div style={{ marginBottom: '32px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '32px', fontWeight: '700', color: 'var(--text-dark)', marginBottom: '8px' }}>
            {isLandlord ? 'My Properties' : 'Assigned Properties'}
          </h1>
          <p style={{ color: 'var(--text-light)', fontSize: '14px' }}>Manage and view your property listings</p>
        </div>
        {isLandlord && (
          <Link to="/properties/new" className="button success">
            Add New Property
          </Link>
        )}
      </div>
      
      {error && <div className="alert error">{error}</div>}
      
      <div style={{ marginTop: '24px' }}>
        {properties.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: '48px 24px' }}>
            <p style={{ fontSize: '16px', color: 'var(--text-light)', marginBottom: '16px' }}>
              {isLandlord ? 'No properties yet' : 'No properties assigned yet'}
            </p>
            {isLandlord && (
              <Link to="/properties/new" className="button success">
                Create Your First Property
              </Link>
            )}
          </div>
        ) : (
          <div className="table-responsive">
            <table>
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Address</th>
                  <th>City</th>
                  <th>Monthly Rent</th>
                  <th>Status</th>
                  {isLandlord && <th>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {properties.map(property => (
                  <tr key={property.id}>
                    <td style={{ fontWeight: '600', color: 'var(--text-dark)' }}>{property.title}</td>
                    <td style={{ color: 'var(--text-light)' }}>{property.address}</td>
                    <td style={{ color: 'var(--text-light)' }}>{property.city}</td>
                    <td style={{ fontWeight: '600', color: 'var(--primary-color)' }}>${property.monthly_rent.toFixed(2)}</td>
                    <td>
                      <span className={`badge ${property.is_available ? 'success' : 'danger'}`}>
                        {property.is_available ? 'Available' : 'Occupied'}
                      </span>
                    </td>
                    {isLandlord && (
                      <td>
                        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                          <Link 
                            to={`/properties/${property.id}`} 
                            className="button"
                            style={{ 
                              fontSize: '12px', 
                              padding: '8px 14px', 
                              background: 'linear-gradient(135deg, #06b6d4 0%, #0891b2 100%)',
                              color: 'white',
                              textDecoration: 'none',
                              borderRadius: '6px',
                              fontWeight: '600',
                              border: 'none',
                              cursor: 'pointer',
                              transition: 'all 0.3s ease'
                            }}
                            onMouseEnter={(e) => e.target.style.transform = 'translateY(-2px)'}
                            onMouseLeave={(e) => e.target.style.transform = 'translateY(0)'}
                          >
                            View
                          </Link>
                          <button 
                            onClick={() => deleteProperty(property.id)} 
                            className="button danger"
                            style={{ 
                              fontSize: '12px', 
                              padding: '8px 14px',
                              background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
                              color: 'white',
                              border: 'none',
                              borderRadius: '6px',
                              fontWeight: '600',
                              cursor: 'pointer',
                              transition: 'all 0.3s ease'
                            }}
                            onMouseEnter={(e) => e.target.style.transform = 'translateY(-2px)'}
                            onMouseLeave={(e) => e.target.style.transform = 'translateY(0)'}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

export default PropertiesPage
