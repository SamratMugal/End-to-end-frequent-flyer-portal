import React, { useState } from 'react'
import type { FrequentFlyerMember } from '../types'
import { Award, Plane, Calendar, CreditCard, ArrowRight, ShieldCheck, Mail, Phone, MapPin, CheckCircle } from 'lucide-react'

interface MemberDetailProps {
  member: FrequentFlyerMember | null
  onOpenRedeem: () => void
  onOpenClaim: () => void
}

export const MemberDetail: React.FC<MemberDetailProps> = ({
  member,
  onOpenRedeem,
  onOpenClaim,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'flights' | 'redemptions'>('flights')

  if (!member) {
    return (
      <div className="member-detail-empty" role="region" aria-label="Member Details View">
        <p>Select a frequent flyer member to view their profile, tier progress, and flight ledger.</p>
      </div>
    )
  }

  // Calculate tier progress percentage
  const totalTierTarget = member.tierPoints + member.tierPointsToNext
  const progressPct = totalTierTarget > 0 ? Math.min(100, Math.round((member.tierPoints / totalTierTarget) * 100)) : 100

  return (
    <section className="member-detail-container" aria-label={`Frequent Flyer Profile for ${member.firstName} ${member.lastName}`}>
      {/* Profile Header */}
      <div className="detail-header-card">
        <div className="detail-header-top">
          <div>
            <div className="member-identity-row">
              <h2 className="detail-member-name">{member.firstName} {member.lastName}</h2>
              <span className={`tier-badge tier-${member.tier.toLowerCase().replace(' ', '-')}`}>
                <Award size={14} aria-hidden="true" />
                {member.tier}
              </span>
              <span className="account-status-tag">
                <ShieldCheck size={13} aria-hidden="true" />
                {member.status}
              </span>
            </div>
            <p className="detail-account-sub">
              Account ID: <strong>{member.ffNumber}</strong> | Passport: <strong>{member.passport}</strong> | Enrolled: {member.joinedDate}
            </p>
          </div>

          <div className="detail-quick-actions">
            <button
              type="button"
              className="btn-secondary"
              onClick={onOpenClaim}
              aria-label="Claim Flight Miles"
            >
              <Plane size={14} aria-hidden="true" />
              <span>Claim Flight Miles</span>
            </button>
            <button
              type="button"
              className="btn-primary"
              onClick={onOpenRedeem}
              aria-label="Redeem & Upgrades"
            >
              <CreditCard size={14} aria-hidden="true" />
              <span>Redeem & Upgrades</span>
            </button>
          </div>
        </div>

        {/* Member Contact Information Row */}
        <div className="contact-info-strip">
          <div className="contact-item">
            <Mail size={14} aria-hidden="true" />
            <span>{member.email}</span>
          </div>
          <div className="contact-item">
            <Phone size={14} aria-hidden="true" />
            <span>{member.phone}</span>
          </div>
          <div className="contact-item">
            <MapPin size={14} aria-hidden="true" />
            <span>Base: {member.homeAirport}</span>
          </div>
          <div className="contact-item">
            <Calendar size={14} aria-hidden="true" />
            <span>Tier Expiry: {member.expiresDate}</span>
          </div>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="metrics-grid">
        <div className="metric-box">
          <span className="metric-title">Available Balance</span>
          <div className="metric-number-group">
            <span className="metric-number">{member.availableMiles.toLocaleString()}</span>
            <span className="metric-unit">Miles</span>
          </div>
          <span className="metric-hint">Available for flight redemptions and upgrades</span>
        </div>

        <div className="metric-box">
          <span className="metric-title">Tier Status Progress</span>
          <div className="metric-number-group">
            <span className="metric-number">{member.tierPoints.toLocaleString()}</span>
            <span className="metric-unit">Points</span>
          </div>
          <div className="progress-track" role="progressbar" aria-valuenow={progressPct} aria-valuemin={0} aria-valuemax={100}>
            <div className="progress-fill" style={{ width: `${progressPct}%` }}></div>
          </div>
          <span className="metric-hint">
            {member.tierPointsToNext > 0
              ? `${member.tierPointsToNext.toLocaleString()} points needed to advance to next tier`
              : 'Highest tier achieved for current qualifying period'}
          </span>
        </div>

        <div className="metric-box">
          <span className="metric-title">Lifetime Distance</span>
          <div className="metric-number-group">
            <span className="metric-number">{member.lifetimeMiles.toLocaleString()}</span>
            <span className="metric-unit">Miles</span>
          </div>
          <span className="metric-hint">Total cumulative mileage recorded across carrier network</span>
        </div>
      </div>

      {/* Ledger & Activity Section */}
      <div className="activity-section">
        <div className="activity-header">
          <h3 className="activity-title">Flight Activity & Miles Ledger</h3>
          <div className="sub-tab-group" role="tablist" aria-label="Ledger views">
            <button
              type="button"
              role="tab"
              aria-selected={activeSubTab === 'flights'}
              className={`sub-tab-btn ${activeSubTab === 'flights' ? 'sub-tab-active' : ''}`}
              onClick={() => setActiveSubTab('flights')}
            >
              Flight History ({member.flightHistory.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeSubTab === 'redemptions'}
              className={`sub-tab-btn ${activeSubTab === 'redemptions' ? 'sub-tab-active' : ''}`}
              onClick={() => setActiveSubTab('redemptions')}
            >
              Redemptions ({member.redemptionHistory.length})
            </button>
          </div>
        </div>

        {activeSubTab === 'flights' ? (
          <div className="table-responsive">
            {member.flightHistory.length === 0 ? (
              <div className="empty-table-state">
                <p>No recorded flights for this member yet.</p>
                <button
                  type="button"
                  className="btn-secondary btn-sm"
                  onClick={onOpenClaim}
                  aria-label="Credit missing flight now"
                >
                  Credit Missing Flight
                </button>
              </div>
            ) : (
              <table className="corporate-table" aria-label="Flight Activity Records">
                <thead>
                  <tr>
                    <th scope="col">Flight No.</th>
                    <th scope="col">Routing</th>
                    <th scope="col">Date</th>
                    <th scope="col">Cabin Class</th>
                    <th scope="col" className="text-right">Miles Earned</th>
                    <th scope="col">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {member.flightHistory.map((flight) => (
                    <tr key={flight.id}>
                      <td className="font-semibold">{flight.flightNumber}</td>
                      <td>
                        <span className="route-indicator">
                          {flight.origin} <ArrowRight size={12} aria-hidden="true" /> {flight.destination}
                        </span>
                      </td>
                      <td>{flight.date}</td>
                      <td>{flight.cabinClass}</td>
                      <td className="text-right font-mono text-positive">+{flight.milesEarned.toLocaleString()}</td>
                      <td>
                        <span className="badge-status-credited">
                          <CheckCircle size={12} aria-hidden="true" />
                          {flight.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        ) : (
          <div className="table-responsive">
            {member.redemptionHistory.length === 0 ? (
              <div className="empty-table-state">
                <p>No redemption transactions recorded yet.</p>
                <button
                  type="button"
                  className="btn-secondary btn-sm"
                  onClick={onOpenRedeem}
                  aria-label="Redeem upgrade or lounge pass now"
                >
                  Process New Redemption
                </button>
              </div>
            ) : (
              <table className="corporate-table" aria-label="Redemption History Records">
                <thead>
                  <tr>
                    <th scope="col">Date</th>
                    <th scope="col">Type</th>
                    <th scope="col">Description</th>
                    <th scope="col" className="text-right">Miles Deducted</th>
                    <th scope="col">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {member.redemptionHistory.map((red) => (
                    <tr key={red.id}>
                      <td>{red.date}</td>
                      <td><span className="redemption-type-badge">{red.type}</span></td>
                      <td>{red.description}</td>
                      <td className="text-right font-mono text-deduction">-{red.milesDeducted.toLocaleString()}</td>
                      <td><span className="badge-status-approved">{red.status}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>
    </section>
  )
}
