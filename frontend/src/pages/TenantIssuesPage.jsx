import React, { useState, useEffect } from 'react'
import { issueService } from '../services'
import { useAuthStore } from '../context/store'
import api from '../services/api'

export const TenantIssuesPage = () => {
  const { user } = useAuthStore()
  const [leases, setLeases] = useState([])
  const [selectedPropertyId, setSelectedPropertyId] = useState(null)
  const [properties, setProperties] = useState({})
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [issues, setIssues] = useState([])
  
  const [issueForm, setIssueForm] = useState({
    category: 'plumbing',
    title: '',
    description: '',
    urgency: 'medium',
    image_url: '',
  })

  useEffect(() => {
    fetchLeases()
  }, [])

  const fetchLeases = async () => {
    try {
      setLoading(true)
      // Get tenant's leases from the new endpoint
      const response = await api.get('/properties/tenant/leases')
      const leases = response.data
      
      if (leases && leases.length > 0) {
        setSelectedPropertyId(leases[0].property_id)
        setLeases(leases)
        
        // Fetch issues for first property
        try {
          const issuesResponse = await issueService.getPropertyIssues(leases[0].property_id)
          setIssues(issuesResponse.data)
        } catch (err) {
          console.error('Failed to fetch issues:', err)
        }
      }
      
      setError('')
    } catch (err) {
      setError('Failed to load your properties. Make sure you have been assigned a property by your landlord.')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const handlePropertyChange = async (propertyId) => {
    setSelectedPropertyId(propertyId)
    try {
      const response = await issueService.getPropertyIssues(propertyId)
      setIssues(response.data)
    } catch (err) {
      console.error('Failed to fetch issues:', err)
      setIssues([])
    }
  }

  const submitIssue = async (e) => {
    e.preventDefault()
    if (!selectedPropertyId) {
      setError('Please select a property')
      return
    }

    setSubmitting(true)
    setError('')
    setSuccessMessage('')

    try {
      // Find the lease for this property
      const selectedLease = leases.find(l => l.property_id === selectedPropertyId)
      if (!selectedLease) {
        setError('Property lease not found')
        setSubmitting(false)
        return
      }

      await issueService.submitIssue({
        property_id: selectedPropertyId,
        lease_id: selectedLease.lease_id,
        category: issueForm.category,
        title: issueForm.title,
        description: issueForm.description,
        urgency: issueForm.urgency,
        image_url: issueForm.image_url,
      })

      setSuccessMessage('Issue reported successfully! The landlord has been notified.')
      
      // Clear form
      setIssueForm({
        category: 'plumbing',
        title: '',
        description: '',
        urgency: 'medium',
        image_url: '',
      })

      // Refresh issues
      const response = await issueService.getPropertyIssues(selectedPropertyId)
      setIssues(response.data)
    } catch (err) {
      const errorMsg = err.response?.data?.detail || err.message || 'Failed to report issue'
      setError(errorMsg)
      console.error('Error submitting issue:', err)
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return <div className="loading"><div className="spinner"></div></div>
  }

  if (leases.length === 0) {
    return (
      <div className="container">
        <h1>Report an Issue</h1>
        <div className="alert warning">
          You don't have any properties assigned yet. Once a landlord assigns you a property, you'll be able to report issues here.
        </div>
      </div>
    )
  }

  return (
    <div className="container">
      <h1>Report a Problem</h1>
      
      {error && <div className="alert error">{error}</div>}
      {successMessage && <div className="alert success">{successMessage}</div>}

      <div className="card">
        <h2>Report Maintenance Issue</h2>
        <p>Let your landlord know about any maintenance issues such as plumbing, water, electrical, or structural problems.</p>

        <form onSubmit={submitIssue}>
          <div className="form-group">
            <label>Property *</label>
            <select
              value={selectedPropertyId || ''}
              onChange={(e) => handlePropertyChange(parseInt(e.target.value))}
              required
              disabled={submitting}
            >
              <option value="">Select a property...</option>
              {leases.map(lease => (
                <option key={lease.lease_id} value={lease.property_id}>
                  {lease.property_title} - {lease.property_city}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>Category *</label>
            <select
              value={issueForm.category}
              onChange={(e) => setIssueForm({ ...issueForm, category: e.target.value })}
              disabled={submitting}
              required
            >
              <option value="plumbing">Plumbing (water leaks, pipes, etc.)</option>
              <option value="electrical">Electrical (lights, outlets, etc.)</option>
              <option value="structural">Structural (walls, cracks, etc.)</option>
              <option value="heating">Heating & Cooling (AC, heat, etc.)</option>
              <option value="appliance">Appliance (fridge, stove, etc.)</option>
              <option value="door_lock">Door & Lock (broken lock, stuck door, etc.)</option>
              <option value="window">Window & Blinds</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div className="form-group">
            <label>Title *</label>
            <input
              type="text"
              placeholder="e.g., Water leaking from bathroom ceiling"
              value={issueForm.title}
              onChange={(e) => setIssueForm({ ...issueForm, title: e.target.value })}
              disabled={submitting}
              required
            />
          </div>

          <div className="form-group">
            <label>Description *</label>
            <textarea
              placeholder="Describe the problem in detail..."
              value={issueForm.description}
              onChange={(e) => setIssueForm({ ...issueForm, description: e.target.value })}
              disabled={submitting}
              required
              rows="5"
            />
          </div>

          <div className="form-group">
            <label>Urgency Level *</label>
            <select
              value={issueForm.urgency}
              onChange={(e) => setIssueForm({ ...issueForm, urgency: e.target.value })}
              disabled={submitting}
            >
              <option value="low">Low (can wait)</option>
              <option value="medium">Medium (within days)</option>
              <option value="high">High (within 24 hours)</option>
              <option value="urgent">Urgent (immediate)</option>
            </select>
          </div>

          <div className="form-group">
            <label>Image URL (optional)</label>
            <input
              type="url"
              placeholder="https://example.com/image.jpg"
              value={issueForm.image_url}
              onChange={(e) => setIssueForm({ ...issueForm, image_url: e.target.value })}
              disabled={submitting}
            />
          </div>

          <button type="submit" className="button success" disabled={submitting}>
            {submitting ? 'Submitting...' : 'Report Issue'}
          </button>
        </form>
      </div>

      {/* Issues List */}
      {selectedPropertyId && issues && issues.length > 0 && (
        <div className="card" style={{ marginTop: '30px' }}>
          <h2>Your Reported Issues</h2>
          <div className="table-responsive">
            <table>
              <thead>
                <tr>
                  <th>Category</th>
                  <th>Title</th>
                  <th>Urgency</th>
                  <th>Status</th>
                  <th>Reported Date</th>
                </tr>
              </thead>
              <tbody>
                {issues.map(issue => (
                  <tr key={issue.id}>
                    <td><span className="badge">{issue.category}</span></td>
                    <td>{issue.title}</td>
                    <td>
                      <span className={`badge ${
                        issue.urgency === 'urgent' ? 'danger' : 
                        issue.urgency === 'high' ? 'warning' : 
                        'info'
                      }`}>
                        {issue.urgency}
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${
                        issue.status === 'resolved' ? 'success' : 
                        issue.status === 'in_progress' ? 'warning' : 
                        'info'
                      }`}>
                        {issue.status}
                      </span>
                    </td>
                    <td>{new Date(issue.declared_at).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}

export default TenantIssuesPage
