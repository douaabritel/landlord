import React from 'react'
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import Navbar from './components/Navbar'
import PrivateRoute from './pages/PrivateRoute'

// Auth Pages
import LoginPage from './pages/LoginPage'
import SignupPage from './pages/SignupPage'
import HomePage from './pages/HomePage'

// Landlord Pages
import LandlordDashboard from './pages/LandlordDashboard'
import PropertiesPage from './pages/PropertiesPage'
import CreatePropertyPage from './pages/CreatePropertyPage'
import PropertyDetailPage from './pages/PropertyDetailPage'
import IssuesPage from './pages/IssuesPage'

// Tenant Pages
import TenantDashboard from './pages/TenantDashboard'

function App() {
  return (
    <Router>
      <Navbar />
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<HomePage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
        
        {/* Landlord Routes */}
        <Route
          path="/dashboard"
          element={
            <PrivateRoute requiredRole="landlord">
              <LandlordDashboard />
            </PrivateRoute>
          }
        />
        
        <Route
          path="/properties"
          element={
            <PrivateRoute requiredRole="landlord">
              <PropertiesPage />
            </PrivateRoute>
          }
        />
        
        <Route
          path="/properties/new"
          element={
            <PrivateRoute requiredRole="landlord">
              <CreatePropertyPage />
            </PrivateRoute>
          }
        />
        
        <Route
          path="/properties/:id"
          element={
            <PrivateRoute>
              <PropertyDetailPage />
            </PrivateRoute>
          }
        />
        
        <Route
          path="/issues"
          element={
            <PrivateRoute requiredRole="landlord">
              <IssuesPage />
            </PrivateRoute>
          }
        />
        
        {/* Tenant Routes */}
        <Route
          path="/tenant-dashboard"
          element={
            <PrivateRoute requiredRole="tenant">
              <TenantDashboard />
            </PrivateRoute>
          }
        />
        
        <Route
          path="/my-properties"
          element={
            <PrivateRoute requiredRole="tenant">
              <PropertiesPage />
            </PrivateRoute>
          }
        />
        
        <Route
          path="/my-properties/:id"
          element={
            <PrivateRoute requiredRole="tenant">
              <PropertyDetailPage />
            </PrivateRoute>
          }
        />
        
        {/* Catch all */}
        <Route path="*" element={<HomePage />} />
      </Routes>
    </Router>
  )
}

export default App
