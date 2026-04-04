import React, { useState, useEffect } from 'react'
import { issueService } from '../services'
import api from '../services/api'
import { Link } from 'react-router-dom'

export const IssuesPage = () => {
  const [issues, setIssues] = useState([])
  const [properties, setProperties] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState('all') // all, open, in_progress

  useEffect(() => {
    fetchIssues()
  }, [])

  const fetchIssues = async () => {
    try {
      setLoading(true)
      // Fetch all properties first
      const propsResponse = await api.get('/properties/')
      const propsData = propsResponse.data
      setProperties(propsData)

      // Fetch issues for each property
      const allIssues = []
      for (const prop of propsData) {
        try {
          const issuesResponse = await api.get(`/issues/property/${prop.id}`)
          const issuesData = issuesResponse.data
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
      
      // If marking as fixed, remove from display
      if (newStatus === 'fixed') {
        setIssues(issues.filter(issue => issue.id !== issueId))
      } else {
        setIssues(issues.map(issue => 
          issue.id === issueId ? { ...issue, status: newStatus } : issue
        ))
      }
    } catch (err) {
      alert('Failed to update issue status')
    }
  }

  const filteredIssues = issues.filter(issue => {
    // Don't show fixed issues
    if (issue.status === 'fixed') return false
    if (filter === 'open') return issue.status === 'open'
    if (filter === 'in_progress') return issue.status === 'in_progress'
    return true
  })

  const openCount = issues.filter(i => i.status === 'open').length
  const inProgressCount = issues.filter(i => i.status === 'in_progress').length
  const fixedCount = issues.filter(i => i.status === 'fixed').length

  if (loading) return <div className="loading"><div className="spinner"></div></div>

  return (
    <div className="container">
      <div style={{ marginBottom: '32px' }}>
        <h1 style={{ fontSize: '32px', fontWeight: '700', color: '#1f2937', marginBottom: '8px' }}>
          Property Issues
        </h1>
        <p style={{ color: '#6b7280', fontSize: '14px' }}>Track and manage maintenance requests from tenants</p>
      </div>
      
      {error && <div className="alert error">❌ {error}</div>}

      {/* Statistics Cards */}
      <div className="dashboard-grid" style={{ marginBottom: '24px' }}>
        <div className="stat-card accent-danger">
          <h3>Open Issues</h3>
          <div className="value">{openCount}</div>
        </div>
        <div className="stat-card accent-warning">
          <h3>In Progress</h3>
          <div className="value">{inProgressCount}</div>
        </div>
        <div className="stat-card accent-success">
          <h3>Fixed</h3>
          <div className="value">{fixedCount}</div>
        </div>
      </div>

      <div className="card">
        <div style={{ display: 'flex', gap: '12px', marginBottom: '24px', alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <label style={{ fontWeight: '600', color: '#1f2937' }}>Filter:</label>
            <select 
              value={filter} 
              onChange={(e) => setFilter(e.target.value)}
              style={{
                padding: '8px 12px',
                border: '1px solid #e5e7eb',
                borderRadius: '8px',
                backgroundColor: 'white',
                fontWeight: '500',
                cursor: 'pointer'
              }}
            >
              <option value="all">All Active Issues</option>
              <option value="open">Open Only</option>
              <option value="in_progress">In Progress Only</option>
            </select>
          </div>
          <button 
            onClick={() => fetchIssues} 
            className="button"
            style={{ marginLeft: 'auto', padding: '8px 16px', fontSize: '14px' }}
          >
            Refresh
          </button>
        </div>

        {filteredIssues.length === 0 ? (
          <div className="alert info">
            No active issues found. {filter !== 'all' && `Try changing the filter.`}
          </div>
        ) : (
          <div className="table-responsive">
            <table>
              <thead>
                <tr>
                  <th>📍 Property</th>
                  <th>🔨 Issue Type</th>
                  <th>Description</th>
                  <th>Reported By</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {filteredIssues.map(issue => (
                  <tr key={issue.id}>
                    <td style={{ fontWeight: '600' }}>
                      {getPropertyName(issue.property_id)}
                    </td>
                    <td style={{ fontWeight: '500' }}>{issue.category || 'General'}</td>
                    <td>{issue.description}</td>
                    <td>
                      <span style={{ fontSize: '12px', color: '#6b7280' }}>
                        {issue.reported_by_tenant ? '👤 Tenant' : '❓ Unknown'}
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${issue.urgency?.toLowerCase() || 'info'}`}>
                        {issue.urgency || 'Normal'}
                      </span>
                    </td>
                    <td>
                      <select 
                        value={issue.status || 'open'}
                        onChange={(e) => handleStatusChange(issue.id, e.target.value)}
                        style={{
                          padding: '6px 10px',
                          border: '1px solid #e5e7eb',
                          borderRadius: '6px',
                          backgroundColor: issue.status === 'open' ? '#fee2e2' : '#fef3c7',
                          fontWeight: '600',
                          cursor: 'pointer',
                          color: '#1f2937'
                        }}
                      >
                        <option value="open">Open</option>
                        <option value="in_progress">In Progress</option>
                        <option value="fixed">Fixed</option>
                      </select>
                    </td>
                    <td style={{ fontSize: '13px', color: '#6b7280' }}>
                      {new Date(issue.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div style={{ marginTop: '24px' }}>
        <Link to="/dashboard" className="button secondary">
          ← Back to Dashboard
        </Link>
      </div>
    </div>
  )
}

export default IssuesPage
