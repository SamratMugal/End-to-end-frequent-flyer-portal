import React from 'react'
import { FileText } from 'lucide-react'

export const TermsConditions: React.FC = () => {
  return (
    <div className="policy-container" role="main" aria-label="Terms and Conditions Page">
      <div className="policy-header">
        <div className="policy-tag">
          <FileText size={14} aria-hidden="true" />
          <span>Mileage Accrual, Tier Eligibility, and Program Rules</span>
        </div>
        <h2 className="policy-title">Frequent Flyer Membership Terms and Conditions</h2>
        <p className="policy-subtitle">
          These contractual terms govern passenger participation in the loyalty program, tier qualifications, retroactive mileage credits, and operational upgrade processing.
        </p>
      </div>

      <div className="policy-card">
        <h3 className="section-title">1. Tier Qualification & Point Thresholds</h3>
        <p className="section-desc">
          Frequent Flyer tier status is calculated over a rolling 12-month qualification period based on Tier Qualifying Points (TQP) earned on operated scheduled flights:
        </p>
        <ul className="policy-list">
          <li><strong>Silver Tier (25,000 TQP):</strong> Priority check-in, 25% mileage bonus on eligible flights, standard seat selection.</li>
          <li><strong>Gold Tier (50,000 TQP):</strong> Priority baggage delivery, 50% mileage bonus, access to domestic business lounges.</li>
          <li><strong>Platinum Tier (75,000 TQP):</strong> International lounge access with one guest, 75% mileage bonus, priority standby.</li>
          <li><strong>Executive Diamond (100,000+ TQP):</strong> Dedicated 24/7 concierge, guaranteed seat availability in economy up to 24 hours prior to departure, 100% mileage bonus.</li>
        </ul>
      </div>

      <div className="policy-card">
        <h3 className="section-title">2. Retroactive Flight Claims</h3>
        <p className="section-desc">
          Missing flight mileage must be claimed within 180 days of the departure flight date. Floor desk staff require the flight number, departure date, origin, and destination airport to submit a retroactive credit request.
        </p>
      </div>

      <div className="policy-card">
        <h3 className="section-title">3. Miles Redemption & Cabin Upgrades</h3>
        <p className="section-desc">
          Mileage balances have no direct monetary cash value and cannot be transferred between unrelated passenger accounts except through authorized household pooling rules. Cabin upgrades remain subject to operational load factors and available premium inventory at departure gates.
        </p>
      </div>

      <div className="policy-card">
        <h3 className="section-title">4. Compliance & Anti-Fraud Oversight</h3>
        <p className="section-desc">
          The airline reserves the right to suspend or flag accounts where mileage claims do not match verified passenger manifests or where fraudulent booking activity is detected by operational systems.
        </p>
      </div>
    </div>
  )
}
