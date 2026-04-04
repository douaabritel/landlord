import React, { useState } from 'react';
import '../styles/TermsModal.css';

export default function TermsModal({ isOpen, userRole, onAccept, onDecline }) {
  const [scrolled, setScrolled] = useState(false);

  const handleScroll = (e) => {
    const element = e.target;
    const isScrolledToBottom = 
      element.scrollHeight - element.scrollTop <= element.clientHeight + 10;
    setScrolled(isScrolledToBottom);
  };

  if (!isOpen) return null;

  const landlordTerms = [
    {
      title: 'Payment Management & Rent Collection',
      content: 'As a landlord, you are responsible for setting clear payment terms and due dates, issuing receipts (quittances) for all payments received, tracking payments digitally through this platform, and maintaining accurate records for tax and legal purposes. You acknowledge that timely payment collection is essential for maintaining property operations and tenant relationships.'
    },
    {
      title: 'Property Maintenance & Decency Standards',
      content: 'Per Article 11 (Loi n° 67-12), you must maintain the property in decent, habitable condition including roof and structural integrity, plumbing and electrical systems, adequate heating and water supply, and functioning appliances per lease terms. You commit to making repairs promptly and keeping common areas clean and maintained at all times.'
    },
    {
      title: 'Tenant Rights & Legal Obligations',
      content: 'You acknowledge that tenants have the right to quiet enjoyment of the property. Proper notice of 15 or more days is required for any inspections or entries. Security deposits are capped at 2 months rent and must be held in separate accounts. Rent increases are limited to 8% after 3 years per Article 6. All lease terms must comply with local and national rental laws.'
    },
    {
      title: 'Data Access & Usage',
      content: 'By using this platform, you authorize PropertyHub to collect, store, and access all rental data including tenant information, payment records, lease agreements, property details, and communication history. This data may be used to improve platform services, generate analytics, provide insights, conduct research, and enhance user experience. You consent to PropertyHub analyzing this data for platform optimization and development purposes.'
    },
    {
      title: 'Dispute Resolution',
      content: 'In case of disputes, you agree to document all communications through this platform. You will attempt resolution within 30 days before escalation. Disputes escalate to tribunal de première instance per applicable jurisdiction. Digital records from this platform serve as evidence in legal proceedings. You are responsible for maintaining proof of all transactions.'
    },
    {
      title: 'Late Payment & Enforcement',
      content: 'For unpaid rent, you must issue mise en demeure (15-day payment notice) and document all payment reminders. You agree to follow legal eviction procedures per Article 25 and report disputes to appropriate authorities if needed. This platform automatically tracks payment status and generates reports to support enforcement actions.'
    }
  ];

  const tenantTerms = [
    {
      title: 'Rent Payment Obligations',
      content: 'As a tenant, you agree to pay rent in full on the agreed due date per your lease contract. Late payments trigger formal notice (mise en demeure) and 15-day payment notices may lead to eviction proceedings. All payments must be documented and tracked through this platform. You are responsible for maintaining proof of payment through receipts and app records.'
    },
    {
      title: 'Property Care & Maintenance',
      content: 'You are responsible for preserving the property in good condition including making minor repairs and upkeep, reporting major issues (plumbing, electrical) promptly, not causing damage beyond normal wear and tear, keeping the property clean and habitable, and following proper waste disposal procedures. You acknowledge that negligence may result in financial penalties or deposit deductions.'
    },
    {
      title: 'Lease Terms & Restrictions',
      content: 'You acknowledge that subletting is prohibited without written landlord consent per Article 14. No structural modifications are allowed without permission. You must respect quiet enjoyment principles and allow landlord access for maintenance with proper notice. Compliance with local neighborhood rules is mandatory. You will participate in moving inspections (état des lieux) at lease beginning and end.'
    },
    {
      title: 'Data Access & Usage',
      content: 'By using this platform, you authorize PropertyHub to collect, store, and access all rental data including your personal information, payment records, lease agreements, property inspection results, and communication history. This data may be used to improve platform services, generate analytics, provide insights, and enhance user experience. PropertyHub may analyze this data for platform optimization and development purposes to better serve all users.'
    },
    {
      title: 'Property Inspections & Checklists',
      content: 'During your tenancy, an initial inspection (état des lieux) documents property condition. Monthly checkups via this platform confirm property status through photographic and written evidence. Your landlord is entitled to periodic inspections with 15 or more days notice. A final inspection at lease end determines deposit refund amounts. You agree to cooperate with all inspection procedures.'
    },
    {
      title: 'Dispute & Support Process',
      content: 'If issues arise, you must report problems through this platform immediately and document all communications. Digital records serve as legal evidence in disputes. Disputes are resolved via tribunal de première instance per applicable jurisdiction. This platform provides proof of all interactions and timelines. You agree to cooperate in dispute resolution processes.'
    }
  ];

  const terms = userRole === 'landlord' ? landlordTerms : tenantTerms;

  return (
    <div className="terms-modal-overlay">
      <div className="terms-modal">
        <div className="terms-header">
          <h2>Terms & Conditions Agreement</h2>
          <p className="terms-subtitle">
            Loi n° 67-12 Compliant Property Management
          </p>
        </div>

        <div className="terms-role-badge">
          {userRole === 'landlord' ? 'Landlord Terms & Conditions' : 'Tenant Terms & Conditions'}
        </div>

        <div className="terms-content" onScroll={handleScroll}>
          <div className="terms-intro">
            <p>
              {userRole === 'landlord'
                ? 'By proceeding as a landlord, you agree to manage properties in compliance with Moroccan property law (Loi n° 67-12) and use this platform to facilitate fair, transparent rent collection and property management.'
                : 'By proceeding as a tenant, you agree to fulfill your rental obligations in accordance with Moroccan property law (Loi n° 67-12) and this lease agreement. This platform helps ensure transparent communication and dispute resolution.'}
            </p>
          </div>

          {terms.map((section, index) => (
            <div key={index} className="terms-section">
              <h3 className="terms-section-title">
                {index + 1}. {section.title}
              </h3>
              <p className="terms-section-content">{section.content}</p>
            </div>
          ))}

          <div className="terms-footer-note">
            <p>
              <strong>Legal Basis:</strong> Loi n° 67-12 relative aux obligations du propriétaire et du locataire (Morocco)
            </p>
            <p>
              <strong>Dispute Resolution:</strong> All disputes shall be resolved through tribunal de première instance per applicable jurisdiction.
            </p>
          </div>
        </div>

        <div className="terms-scroll-indicator">
          {!scrolled && <p>↓ Scroll to bottom to continue</p>}
        </div>

        <div className="terms-actions">
          <button
            className="terms-decline-btn"
            onClick={onDecline}
          >
            Decline & Exit
          </button>
          <button
            className={`terms-accept-btn ${!scrolled ? 'disabled' : ''}`}
            onClick={onAccept}
            disabled={!scrolled}
            title={!scrolled ? 'Please scroll to bottom first' : 'Accept and continue'}
          >
            Accept & Continue
          </button>
        </div>
      </div>
    </div>
  );
}
