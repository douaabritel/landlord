import React, { useState, useEffect } from 'react'
import { issueService } from '../services'
import { Link } from 'react-router-dom'

export const IssuesPage = () => {
  const [issues, setIssues] = useState([])
  const [properties, setProperties] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState('all') // all, open, resolved

  useEffect(() => {
    fetchIssues()
  }, [])

  const fetchIssues = async () => {
    try {
      setLoading(true)
      // Fetch all properties first
      const propsResponse = await fetch('/api/properties/')
      const propsData = await propsResponse.json()
      setProperties(propsData)

      // Fetch issues for each property
      const allIssues = []
      for (const prop of propsData) {
        try {
          const issuesResponse = await fetch(`/api/issues/property/${prop.id}`)
          const issuesData = await issuesResponse.json()
          allIssues.push(...issuesData)
        } catch (e) {
          console.error(`Failed to fetch issues for property ${prop.id}`)
        }
      }
      setIssues(allIssues)
      setError('')
    } catch (err) {
      setError('Failed to load issues')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const getPropertyName = (propertyId) => {
    const prop = properties.find(p => p.id === propertyId)
    return prop ? prop.title : `Property #${propertyId}`
  }

  const handleStatusChange = async (issueId, newStatus) => {
    try {
      await issueService.updateIssue(issueId, { status: newStatus })
      setIssues(issues.map(issue => 
        issue.id === issueId ? { ...issue, status: newStatus } : issue
      ))
    } catch (err) {
      alert('Failed to update issue status')
    }
  }

  const filteredIssues = issues.filter(issue => {
    if (filter === 'open') return issue.status === 'open'
    if (filter === 'resolved') return issue.status === 'resolved'
    return true
  })

  if (loading) return <div className="loading"><div className="spinner"></div></div>

  return (
    <div className="container">
      <h1>Property Issues</h1>
      
      {error && <div className="alert error">{error}</div>}

      <div className="card">
        <div style={{ display: 'flex', gap: '10px', marginBottom: '20px', alignItems: 'center' }}>
          <label>Filter by status:</label>
          <select value={filter} onChange={(e) => setFilter(e.target.value)} className="select">
            <option value="all">All Issues</option>
            <option value="open">Open Only</option>
            <option value="resolved">Resolved Only</option>
          </select>
          <button onClick={fetchIssues} className="button" style={{ marginLeft: 'auto' }}>
            Refresh
          </button>
        </div>

        {filteredIssues.length === 0 ? (
          <div className="alert info">
            No issues found. {filter !== 'all' && `Try changing the filter.`}
          </div>
        ) : (
          <div className="table-responsive">
            <table>
              <thead>
                <tr>
                  <th>Property</th>
                  <th>Issue Type</th>
                  <th>Description</th>
                  <th>Reported By</th>
                  <th>Urgency</th>
                  <th>Status</th>
                  <th>Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredIssues.map(issue => (
                  <tr key={issue.id}>
                    <td>
                      <strong>{getPropertyName(issue.property_id)}</strong>
                    </td>
                    <td>{issue.category || 'General'}</td>
                    <td>{issue.description}</td>
                    <td>{issue.reported_by_tenant ? 'Tenant' : 'Unknown'}</td>
                    <td>
                      <span className={`badge ${issue.urgency?.toLowerCase()}`}>
                        {issue.urgency || 'Normal'}
                      </span>
                    </td>
                    <td>
                      <select 
                        value={issue.status || 'open'}
                        onChange={(e) => handleStatusChange(issue.id, e.target.value)}
                        className="select"
                        style={{ width: '120px' }}
                      >
                        <option value="open">Open</option>
                        <option value="in_progress">In Progress</option>
                        <option value="resolved">Resolved</option>
                      </select>
                    </td>
                    <td>{new Date(issue.created_at).toLocaleDateString()}</td>
                    <td>
                      <Link to={`/issues/${issue.id}`} className="button button-small">
                        View
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="card" style={{ marginTop: '20px' }}>
        <h3>Issue Statistics</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '15px' }}>
          <div style={{ textAlign: 'center', padding: '15px', backgroundColor: '#f5f5f5', borderRadius: '8px' }}>
            <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#e74c3c' }}>
              {issues.filter(i => i.status === 'open').length}
            </div>
            <div style={{ color: '#666', marginTop: '5px' }}>Open Issues</div>
          </div>
          <div style={{ textAlign: 'center', padding: '15px', backgroundColor: '#f5f5f5', borderRadius: '8px' }}>
            <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#f39c12' }}>
              {issues.filter(i => i.status === 'in_progress').length}
            </div>
            <div style={{ color: '#666', marginTop: '5px' }}>In Progress</div>
          </div>
          <div style={{ textAlign: 'center', padding: '15px', backgroundColor: '#f5f5f5', borderRadius: '8px' }}>
            <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#27ae60' }}>
              {issues.filter(i => i.status === 'resolved').length}
            </div>
            <div style={{ color: '#666', marginTop: '5px' }}>Resolved</div>
          </div>
        </div>
      </div>

      <Link to="/dashboard" className="button" style={{ marginTop: '20px' }}>
        Back to Dashboard
      </Link>
    </div>
  )
}

export default IssuesPage
