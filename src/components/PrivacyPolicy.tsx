import React from 'react'
import { Shield } from 'lucide-react'

export const PrivacyPolicy: React.FC = () => {
  return (
    <div className="policy-container" role="main" aria-label="Privacy Policy Page">
      <div className="policy-header">
        <div className="policy-tag">
          <Shield size={14} aria-hidden="true" />
          <span>Data Protection & Compliance Standard</span>
        </div>
        <h2 className="policy-title">Frequent Flyer Program Privacy Policy</h2>
        <p className="policy-subtitle">
          Effective Date: October 2026. This policy governs how passenger information, flight histories, and loyalty account balances are collected, stored, and protected by ground staff and terminal systems.
        </p>
      </div>

      <div className="policy-card">
        <h3 className="section-title">1. Information We Collect</h3>
        <p className="section-desc">
          When floor staff enroll passengers or manage existing frequent flyer profiles, the portal processes essential operational data:
        </p>
        <ul className="policy-list">
          <li><strong>Passenger Identity Data:</strong> Legal first name, last name, date of birth, and official passport or travel document numbers required for ticket matching.</li>
          <li><strong>Contact Coordinates:</strong> Verified email addresses and emergency contact phone numbers for mileage statements and flight status notices.</li>
          <li><strong>Flight Itinerary Records:</strong> Carrier flight codes, ticket numbers (e-ticket PNR), origin, destination, cabin class, and mileage accrual calculations.</li>
          <li><strong>Terminal Operational Logs:</strong> Timestamped records of staff transactions, retro-claims, and upgrade redemptions for internal audit and anti-fraud verification.</li>
        </ul>
      </div>

      <div className="policy-card">
        <h3 className="section-title">2. Data Security & Storage Architecture</h3>
        <p className="section-desc">
          In compliance with international aviation data standards and General Data Protection Regulations (GDPR):
        </p>
        <ul className="policy-list">
          <li><strong>Input Sanitization:</strong> All inputs submitted through floor staff terminals undergo real-time sanitization to neutralize malicious scripts and injection vectors.</li>
          <li><strong>Cryptographic Protection:</strong> Data transmitted between airport desk terminals and backend loyalty clusters is encrypted using TLS 1.3 with AES-256 GCM.</li>
          <li><strong>Role-Based Access:</strong> Only authenticated airline staff members possess credentials to view passenger profiles, credit retroactive flights, or process cabin upgrades.</li>
        </ul>
      </div>

      <div className="policy-card">
        <h3 className="section-title">3. Data Retention and Passenger Rights</h3>
        <p className="section-desc">
          Frequent flyer account details remain active for the duration of the passenger loyalty membership. Inactive accounts with zero mileage activity for 36 consecutive months are archived according to airline regulatory standards.
        </p>
        <p className="section-desc">
          Passengers may request account data summaries, rectification of misspelled legal names, or account termination by contacting airline loyalty operations.
        </p>
      </div>
    </div>
  )
}
