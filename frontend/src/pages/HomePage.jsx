import React from 'react'

export const HomePage = () => {
  return (
    <div className="container">
      <div style={{ textAlign: 'center', padding: '50px 20px' }}>
        <h1 style={{ fontSize: '48px', marginBottom: '20px' }}>🏠 Property Management System</h1>
        <p style={{ fontSize: '18px', color: '#666', marginBottom: '30px' }}>
          Manage properties, tenants, payments, and maintenance issues - all in one place
        </p>
        
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '20px', marginTop: '40px' }}>
          <div className="card">
            <h3>For Landlords</h3>
            <p>Manage your properties, track tenants, monitor payments, and handle maintenance requests</p>
          </div>
          
          <div className="card">
            <h3>For Tenants</h3>
            <p>View your rental properties, submit monthly declarations, pay rent, and report issues</p>
          </div>
          
          <div className="card">
            <h3>Secure & Reliable</h3>
            <p>JWT authentication, role-based access, and secure payment tracking</p>
          </div>
        </div>
        
        <div style={{ marginTop: '40px' }}>
          <p>Get started by <a href="/login">logging in</a> or <a href="/signup">creating an account</a></p>
        </div>
      </div>
    </div>
  )
}

export default HomePage
