import React, { useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { propertyService, declarationService, paymentService, issueService } from '../services'
import { useAuthStore } from '../context/store'
import { format } from 'date-fns'
import { InviteTenantModal } from '../components/InviteTenantModal'

export const PropertyDetailPage = () => {
  const { id } = useParams()
  const { user } = useAuthStore()
  const [property, setProperty] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [activeTab, setActiveTab] = useState('overview')
  const [tenants, setTenants] = useState([])
  const [declarations, setDeclarations] = useState([])
  const [leaseId, setLeaseId] = useState(null)
  const [showInviteModal, setShowInviteModal] = useState(false)
  const [issues, setIssues] = useState([])
  const [issuesLoading, setIssuesLoading] = useState(false)
  const [issueForm, setIssueForm] = useState({
    category: 'plumbing',
    title: '',
    description: '',
    urgency: 'medium',
    image_url: '',
  })
  
  // Declaration states
  const [declaration, setDeclaration] = useState(null)
  const [declarationLoading, setDeclarationLoading] = useState(false)
  const [declarationForm, setDeclarationForm] = useState({
    is_clean: true,
    is_undamaged: true,
    no_damage: true,
    notes: '',
    acknowledgement: false,
  })

  useEffect(() => {
    fetchProperty()
  }, [id])

  const fetchProperty = async () => {
    try {
      const response = await propertyService.getProperty(id)
      setProperty(response.data)
      
      // Get tenants for landlord view
      const tenantsResponse = await propertyService.getPropertyTenants(id)
      setTenants(tenantsResponse.data)
      
      if (tenantsResponse.data.length > 0) {
        setLeaseId(tenantsResponse.data[0].id)
      }
      
      // Get issues for this property
      fetchIssues()
    } catch (err) {
      setError('Failed to load property')
    } finally {
      setLoading(false)
    }
  }

  const fetchIssues = async () => {
    try {
      setIssuesLoading(true)
      const response = await issueService.getPropertyIssues(id)
      setIssues(response.data)
    } catch (err) {
      console.error('Failed to load issues:', err)
    } finally {
      setIssuesLoading(false)
    }
  }

  const submitDeclaration = async (e) => {
    e.preventDefault()
    if (!leaseId) {
      setError('No lease found')
      return
    }

    setDeclarationLoading(true)
    const currentMonth = format(new Date(), 'yyyy-MM')
    
    try {
      await declarationService.submitDeclaration({
        property_id: parseInt(id),
        lease_id: leaseId,
        month: currentMonth,
        ...declarationForm,
      })
      
      setDeclaration('submitted')
      setDeclarationForm({
        is_clean: true,
        is_undamaged: true,
        no_damage: true,
        notes: '',
        acknowledgement: false,
      })
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to submit declaration')
    } finally {
      setDeclarationLoading(false)
    }
  }

  const submitIssue = async (e) => {
    e.preventDefault()
    if (!leaseId) {
      setError('No lease found')
      return
    }

    setIssuesLoading(true)
    try {
      await issueService.submitIssue({
        property_id: parseInt(id),
        lease_id: leaseId,
        category: issueForm.category,
        title: issueForm.title,
        description: issueForm.description,
        urgency: issueForm.urgency,
        image_url: issueForm.image_url,
      })
      
      // Clear form and refresh issues
      setIssueForm({
        category: 'plumbing',
        title: '',
        description: '',
        urgency: 'medium',
        image_url: '',
      })
      setError('')
      await fetchIssues()
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to submit issue')
    } finally {
      setIssuesLoading(false)
    }
  }

  if (loading) return <div className="loading"><div className="spinner"></div></div>
  if (!property) return <div className="alert error">Property not found</div>

  return (
    <div className="container">
      <h1>{property.title}</h1>
      
      {error && <div className="alert error">{error}</div>}
      {declaration === 'submitted' && <div className="alert success">Monthly declaration submitted successfully!</div>}
      
      <div style={{ marginBottom: '20px', borderBottom: '2px solid #ddd' }}>
        <button 
          onClick={() => setActiveTab('overview')}
          className={`button ${activeTab === 'overview' ? '' : 'secondary'}`}
          style={{ marginRight: '10px', backgroundColor: activeTab === 'overview' ? '#3498db' : '#bdc3c7' }}
        >
          Overview
        </button>
        <button 
          onClick={() => setActiveTab('tenants')}
          className={`button ${activeTab === 'tenants' ? '' : 'secondary'}`}
          style={{ marginRight: '10px', backgroundColor: activeTab === 'tenants' ? '#3498db' : '#bdc3c7' }}
        >
          Tenants
        </button>
        <button 
          onClick={() => setActiveTab('declaration')}
          className={`button ${activeTab === 'declaration' ? '' : 'secondary'}`}
          style={{ marginRight: '10px', backgroundColor: activeTab === 'declaration' ? '#3498db' : '#bdc3c7' }}
        >
          {user?.role === 'tenant' ? 'Monthly Declaration' : 'Declaration Status'}
        </button>
        <button 
          onClick={() => setActiveTab('issues')}
          className={`button ${activeTab === 'issues' ? '' : 'secondary'}`}
          style={{ backgroundColor: activeTab === 'issues' ? '#3498db' : '#bdc3c7' }}
        >
          Issues
        </button>
      </div>
      
      {activeTab === 'overview' && (
        <div className="card">
          <h2>Property Details</h2>
          <p><strong>Address:</strong> {property.address}</p>
          <p><strong>City:</strong> {property.city}</p>
          <p><strong>Bedrooms:</strong> {property.bedrooms}</p>
          <p><strong>Bathrooms:</strong> {property.bathrooms}</p>
          <p><strong>Monthly Rent:</strong> ${property.monthly_rent.toFixed(2)}</p>
          <p><strong>Status:</strong> <span className={`badge ${property.is_available ? 'success' : 'danger'}`}>{property.is_available ? 'Available' : 'Occupied'}</span></p>
          {property.description && (
            <p><strong>Description:</strong> {property.description}</p>
          )}
        </div>
      )}
      
      {activeTab === 'tenants' && (
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <h2 style={{ margin: 0 }}>Tenants</h2>
            {user?.role === 'landlord' && property?.is_available && (
              <button 
                className="button success"
                onClick={() => setShowInviteModal(true)}
              >
                + Invite Tenant
              </button>
            )}
          </div>
          {tenants.length === 0 ? (
            <p>No tenants assigned to this property yet.</p>
          ) : (
            <div className="table-responsive">
              <table>
                <thead>
                  <tr>
                    <th>Tenant ID</th>
                    <th>Monthly Rent</th>
                    <th>Start Date</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {tenants.map(tenant => (
                    <tr key={tenant.id}>
                      <td>{tenant.tenant_id}</td>
                      <td>${tenant.monthly_rent.toFixed(2)}</td>
                      <td>{format(new Date(tenant.start_date), 'MMM dd, yyyy')}</td>
                      <td><span className={`badge ${tenant.is_active ? 'success' : 'danger'}`}>{tenant.is_active ? 'Active' : 'Inactive'}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
      
      {activeTab === 'declaration' && (
        <div className="card">
          {user?.role === 'tenant' ? (
            // TENANT VIEW - Show Declaration Form
            <>
              <h2>Monthly Declaration (MANDATORY BEFORE PAYMENT)</h2>
              
              <form onSubmit={submitDeclaration}>
                <div className="form-group">
                  <label>
                    <input
                      type="checkbox"
                      checked={declarationForm.is_clean}
                      onChange={(e) => setDeclarationForm({ ...declarationForm, is_clean: e.target.checked })}
                      disabled={declarationLoading}
                    />
                    {' '}Property is clean
                  </label>
                </div>
                
                <div className="form-group">
                  <label>
                    <input
                      type="checkbox"
                      checked={declarationForm.is_undamaged}
                      onChange={(e) => setDeclarationForm({ ...declarationForm, is_undamaged: e.target.checked })}
                      disabled={declarationLoading}
                    />
                    {' '}Nothing is broken
                  </label>
                </div>
                
                <div className="form-group">
                  <label>
                    <input
                      type="checkbox"
                      checked={declarationForm.no_damage}
                      onChange={(e) => setDeclarationForm({ ...declarationForm, no_damage: e.target.checked })}
                      disabled={declarationLoading}
                    />
                    {' '}No damage
                  </label>
                </div>
                
                <div className="form-group">
                  <label>Additional Notes (optional)</label>
                  <textarea
                    value={declarationForm.notes}
                    onChange={(e) => setDeclarationForm({ ...declarationForm, notes: e.target.value })}
                    disabled={declarationLoading}
                  />
                </div>
                
                <div className="form-group">
                  <label>
                    <input
                      type="checkbox"
                      checked={declarationForm.acknowledgement}
                      onChange={(e) => setDeclarationForm({ ...declarationForm, acknowledgement: e.target.checked })}
                      disabled={declarationLoading}
                      required
                    />
                    {' '}I acknowledge that the above information is true and accurate
                  </label>
                </div>
                
                <button type="submit" className="button success" disabled={declarationLoading || !declarationForm.acknowledgement}>
                  {declarationLoading ? 'Submitting...' : 'Submit Declaration'}
                </button>
              </form>
            </>
          ) : (
            // LANDLORD VIEW - Show Declaration Status/History
            <>
              <h2>Declaration Status</h2>
              
              {declarations && declarations.length > 0 ? (
                <div className="table-responsive">
                  <table>
                    <thead>
                      <tr>
                        <th>Month</th>
                        <th>Clean</th>
                        <th>Nothing Broken</th>
                        <th>No Damage</th>
                        <th>Notes</th>
                        <th>Submitted Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {declarations.map(decl => (
                        <tr key={decl.id}>
                          <td><strong>{decl.month}</strong></td>
                          <td>{decl.is_clean ? '✓' : '✗'}</td>
                          <td>{decl.is_undamaged ? '✓' : '✗'}</td>
                          <td>{decl.no_damage ? '✓' : '✗'}</td>
                          <td>{decl.notes || '-'}</td>
                          <td>{new Date(decl.declared_at).toLocaleDateString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="alert info">
                  No declarations submitted yet. Tenants must complete the monthly declaration before paying rent.
                </div>
              )}
            </>
          )}
        </div>
      )}
      
      {activeTab === 'issues' && (
        <div className="card">
          {user?.role === 'tenant' ? (
            // TENANT VIEW - Report Issue Form
            <>
              <h2>Report a Problem</h2>
              <p>Let the landlord know about any maintenance issues such as plumbing, water, electrical, or structural problems.</p>
              
              <form onSubmit={submitIssue}>
                <div className="form-group">
                  <label>Category *</label>
                  <select
                    value={issueForm.category}
                    onChange={(e) => setIssueForm({ ...issueForm, category: e.target.value })}
                    disabled={issuesLoading}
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
                    disabled={issuesLoading}
                    required
                  />
                </div>
                
                <div className="form-group">
                  <label>Description *</label>
                  <textarea
                    placeholder="Describe the problem in detail..."
                    value={issueForm.description}
                    onChange={(e) => setIssueForm({ ...issueForm, description: e.target.value })}
                    disabled={issuesLoading}
                    required
                    rows="5"
                  />
                </div>
                
                <div className="form-group">
                  <label>Urgency Level *</label>
                  <select
                    value={issueForm.urgency}
                    onChange={(e) => setIssueForm({ ...issueForm, urgency: e.target.value })}
                    disabled={issuesLoading}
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
                    disabled={issuesLoading}
                  />
                </div>
                
                <button type="submit" className="button success" disabled={issuesLoading}>
                  {issuesLoading ? 'Submitting...' : 'Report Issue'}
                </button>
              </form>
            </>
          ) : (
            // LANDLORD VIEW - View Issues
            <>
              <h2>Maintenance Issues</h2>
            </>
          )}
          
          {/* Issues List - shown to both tenant and landlord */}
          {issues && issues.length > 0 ? (
            <div className="table-responsive" style={{ marginTop: '30px' }}>
              <h3>{user?.role === 'tenant' ? 'Your Reported Issues' : 'All Issues'}</h3>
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
          ) : (
            <div className="alert info" style={{ marginTop: '20px' }}>
              {user?.role === 'tenant' ? 'No issues reported yet.' : 'No issues have been reported for this property.'}
            </div>
          )}
        </div>
      )}
      
      {showInviteModal && (
        <InviteTenantModal
          propertyId={parseInt(id)}
          onClose={() => setShowInviteModal(false)}
          onSuccess={() => setShowInviteModal(false)}
        />
      )}
    </div>
  )
}

export default PropertyDetailPage
