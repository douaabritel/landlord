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
          <h1 style={{ fontSize: '32px', fontWeight: '700', color: '#1f2937', marginBottom: '8px' }}>
            {isLandlord ? 'My Properties' : 'Assigned Properties'}
          </h1>
          <p style={{ color: '#6b7280', fontSize: '14px' }}>Manage and view your property listings</p>
        </div>
        {isLandlord && (
          <Link to="/properties/new" className="button success">
            Add New Property
          </Link>
        )}
      </div>
      
      {error && <div className="alert error">❌ {error}</div>}
      
      <div style={{ marginTop: '24px' }}>
        {properties.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: '48px 24px' }}>
            <p style={{ fontSize: '16px', color: '#6b7280', marginBottom: '16px' }}>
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
                    <td style={{ fontWeight: '600' }}>{property.title}</td>
                    <td>{property.address}</td>
                    <td>{property.city}</td>
                    <td style={{ fontWeight: '600', color: '#6366f1' }}>${property.monthly_rent.toFixed(2)}</td>
                    <td>
                      <span className={`badge ${property.is_available ? 'success' : 'danger'}`}>
                        {property.is_available ? 'Available' : 'Occupied'}
                      </span>
                    </td>
                    {isLandlord && (
                      <td>
                        <div style={{ display: 'flex', gap: '6px' }}>
                          <Link 
                            to={`/properties/${property.id}`} 
                            className="button"
                            style={{ fontSize: '12px', padding: '6px 10px', backgroundColor: '#3b82f6' }}
                          >
                            View
                          </Link>
                          <Link 
                            to={`/properties/${property.id}/edit`} 
                            className="button"
                            style={{ fontSize: '12px', padding: '6px 10px', backgroundColor: '#f59e0b' }}
                          >
                            Edit
                          </Link>
                          <button 
                            onClick={() => deleteProperty(property.id)} 
                            className="button danger"
                            style={{ fontSize: '12px', padding: '6px 10px' }}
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
