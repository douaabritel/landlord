import React, { useState, useEffect } from 'react'
import { propertyService } from '../services'
import { Link } from 'react-router-dom'

export const PropertiesPage = () => {
  const [properties, setProperties] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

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
      <h1>My Properties</h1>
      
      {error && <div className="alert error">{error}</div>}
      
      <Link to="/properties/new" className="button">Add New Property</Link>
      
      <div style={{ marginTop: '30px' }}>
        {properties.length === 0 ? (
          <div className="alert warning">No properties yet. <Link to="/properties/new">Create one</Link></div>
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
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {properties.map(property => (
                  <tr key={property.id}>
                    <td>{property.title}</td>
                    <td>{property.address}</td>
                    <td>{property.city}</td>
                    <td>${property.monthly_rent.toFixed(2)}</td>
                    <td>
                      <span className={`badge ${property.is_available ? 'success' : 'danger'}`}>
                        {property.is_available ? 'Available' : 'Occupied'}
                      </span>
                    </td>
                    <td>
                      <Link to={`/properties/${property.id}`} className="button" style={{ fontSize: '12px', padding: '5px 10px', marginRight: '5px' }}>View</Link>
                      <Link to={`/properties/${property.id}/edit`} className="button" style={{ fontSize: '12px', padding: '5px 10px', marginRight: '5px' }}>Edit</Link>
                      <button onClick={() => deleteProperty(property.id)} className="button danger" style={{ fontSize: '12px', padding: '5px 10px' }}>Delete</button>
                    </td>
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
