import React from 'react'
import { Link } from 'react-router-dom'
import '../styles/HomePage.css'

export const HomePage = () => {
  return (
    <div className="home-page">
      {/* Hero Section */}
      <section className="hero-section">
        <div className="hero-content">
          <div className="hero-badge">AI-POWERED PROPERTY MANAGEMENT</div>
          
          <h1 className="hero-title">
            Know your tenants.<br />
            <span className="accent-text">Secure your rent.</span>
          </h1>
          
          <p className="hero-description">
            AI-powered property management built for Moroccan landlords. Track behavior, reduce risk, and make smarter decisions.
          </p>
          
          <div className="hero-buttons">
            <Link to="/signup" className="btn btn-primary">Get Started</Link>
            <a href="#features" className="btn btn-secondary">See Demo</a>
          </div>
        </div>
        
        <div className="hero-background">
          <div className="gradient-blob blob-1"></div>
          <div className="gradient-blob blob-2"></div>
          <div className="gradient-blob blob-3"></div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="features-section">
        <div className="container">
          <div className="section-header">
            <h2>Powerful Tools for Landlords</h2>
            <p>Everything you need to manage properties effectively</p>
          </div>

          <div className="features-grid">
            <div className="feature-card">
              <div className="feature-icon">■</div>
              <h3>Portfolio Analytics</h3>
              <p>Get AI-powered insights about your properties, tenants, and rental performance with risk scoring</p>
            </div>

            <div className="feature-card">
              <div className="feature-icon">■</div>
              <h3>Payment Tracking</h3>
              <p>Monitor rent payments with automated status tracking - early, on-time, late, or overdue</p>
            </div>

            <div className="feature-card">
              <div className="feature-icon">■</div>
              <h3>Property Management</h3>
              <p>Manage multiple properties, assign tenants, track lease agreements, and maintain records</p>
            </div>

            <div className="feature-card">
              <div className="feature-icon">■</div>
              <h3>Issue Tracking</h3>
              <p>Report maintenance issues, categorize by severity, and track resolution progress efficiently</p>
            </div>

            <div className="feature-card">
              <div className="feature-icon">■</div>
              <h3>Property Inspections</h3>
              <p>Document property condition with checkups before accepting payments - ensure quality standards</p>
            </div>

            <div className="feature-card">
              <div className="feature-icon">■</div>
              <h3>Risk Intelligence</h3>
              <p>Leverage advanced analytics to analyze your portfolio and identify risks and opportunities</p>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section className="how-it-works">
        <div className="container">
          <div className="section-header">
            <h2>How It Works</h2>
            <p>Simple steps to get you started</p>
          </div>

          <div className="steps-grid">
            <div className="step-card">
              <div className="step-number">1</div>
              <h4>Create Account</h4>
              <p>Sign up as a landlord and set up your profile with property information</p>
            </div>

            <div className="step-card">
              <div className="step-number">2</div>
              <h4>Add Properties</h4>
              <p>Register all your rental properties with details and rental amounts</p>
            </div>

            <div className="step-card">
              <div className="step-number">3</div>
              <h4>Manage Tenants</h4>
              <p>Assign tenants to properties and track their lease agreements</p>
            </div>

            <div className="step-card">
              <div className="step-number">4</div>
              <h4>Track Payments</h4>
              <p>Monitor rent payments and get AI-powered insights about your portfolio</p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="cta-section">
        <div className="cta-content">
          <h2>Ready to manage your properties smarter?</h2>
          <p>Join landlords who are already using PropertyHub to track tenants and secure their rent</p>
          <Link to="/signup" className="btn btn-primary btn-large">Get Started Now</Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="footer">
        <div className="container">
          <div className="footer-content">
            <div className="footer-col">
              <h4>PropertyHub</h4>
              <p>Smart property management for modern landlords</p>
            </div>
            <div className="footer-col">
              <h4>Quick Links</h4>
              <ul>
                <li><Link to="/login">Login</Link></li>
                <li><Link to="/signup">Sign Up</Link></li>
              </ul>
            </div>
            <div className="footer-col">
              <h4>Support</h4>
              <ul>
                <li><a href="#help">Help Center</a></li>
                <li><a href="#docs">Documentation</a></li>
              </ul>
            </div>
          </div>
          <div className="footer-bottom">
            <p>&copy; 2026 PropertyHub. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  )
}

export default HomePage
