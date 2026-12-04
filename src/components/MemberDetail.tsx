import React, { useState } from 'react'
import type { AccountStatus, FrequentFlyerMember } from '../types'
import {
  Award,
  Plane,
  Calendar,
  CreditCard,
  ArrowRight,
  ShieldCheck,
  Mail,
  Phone,
  MapPin,
  CheckCircle,
} from 'lucide-react'

interface MemberDetailProps {
  member: FrequentFlyerMember | null
  isDetailLoading?: boolean
  onOpenRedeem: () => void
  onOpenClaim: () => void
  onUpdateStatus?: (memberId: string, status: AccountStatus) => Promise<boolean>
}

export const MemberDetail: React.FC<MemberDetailProps> = ({
  member,
  isDetailLoading = false,
  onOpenRedeem,
  onOpenClaim,
  onUpdateStatus,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'flights' | 'transactions' | 'claims' | 'redemptions'>('flights')

  if (!member) {
    return (
      <div className="member-detail-empty" role="region" aria-label="Member Details View">
        <p>Select a frequent flyer member to view their profile, tier progress, and flight ledger.</p>
      </div>
    )
  }

  const totalTierTarget = member.tierPoints + member.tierPointsToNext
  const progressPct =
    totalTierTarget > 0 ? Math.min(100, Math.round((member.tierPoints / totalTierTarget) * 100)) : 100

  const flights = member.flightHistory ?? []
  const redemptions = member.redemptionHistory ?? []
  const transactions = member.transactionHistory ?? []
  const claims = member.claimsHistory ?? []

  return (
    <section
      className="member-detail-container"
      aria-label={`Frequent Flyer Profile for ${member.firstName} ${member.lastName}`}
    >
      {/* Profile Header */}
      <div className="detail-header-card">
        <div className="detail-header-top">
          <div>
            <div className="member-identity-row">
              <h2 className="detail-member-name">
                {member.firstName} {member.lastName}
              </h2>
              <span className={`tier-badge tier-${member.tier.toLowerCase().replace(' ', '-')}`}>
                <Award size={14} aria-hidden="true" />
                {member.tier}
              </span>
              <span className={`account-status-tag status-${member.status.toLowerCase()}`}>
                <ShieldCheck size={13} aria-hidden="true" />
                {member.status}
              </span>
            </div>
            <p className="detail-account-sub">
              Account ID: <strong>{member.ffNumber}</strong> | Passport: <strong>{member.passport}</strong> | Enrolled:{' '}
              {member.joinedDate}
            </p>
          </div>

          <div className="detail-quick-actions">
            {onUpdateStatus && (
              <div className="status-control-wrap">
                <label htmlFor="member-status-select" className="sr-only">
                  Update Member Account Status
                </label>
                <select
                  id="member-status-select"
                  className="filter-select"
                  value={member.status}
                  onChange={(e) => void onUpdateStatus(member.id, e.target.value as AccountStatus)}
                  aria-label="Member Account Status"
                >
                  <option value="Active">Active</option>
                  <option value="Flagged">Flagged</option>
                  <option value="Suspended">Suspended</option>
                </select>
              </div>
            )}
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
      <div className="metrics-grid metrics-grid-4">
        <div className="metric-box">
          <span className="metric-title">Available Balance</span>
          <div className="metric-number-group">
            <span className="metric-number">{member.availableMiles.toLocaleString()}</span>
            <span className="metric-unit">Miles</span>
          </div>
          <span className="metric-hint">Available for flight redemptions and upgrades</span>
        </div>

        <div className="metric-box">
          <span className="metric-title">Total Earned Miles</span>
          <div className="metric-number-group">
            <span className="metric-number">{(member.totalEarnedMiles ?? member.lifetimeMiles).toLocaleString()}</span>
            <span className="metric-unit">Miles</span>
          </div>
          <span className="metric-hint">Lifetime Distance: {member.lifetimeMiles.toLocaleString()} miles</span>
        </div>

        <div className="metric-box">
          <span className="metric-title">Total Redeemed Miles</span>
          <div className="metric-number-group">
            <span className="metric-number">{(member.totalRedeemedMiles ?? 0).toLocaleString()}</span>
            <span className="metric-unit">Miles</span>
          </div>
          <span className="metric-hint">Cumulative miles deducted across rewards</span>
        </div>

        <div className="metric-box">
          <span className="metric-title">Tier Status Progress</span>
          <div className="metric-number-group">
            <span className="metric-number">{member.tierPoints.toLocaleString()}</span>
            <span className="metric-unit">Points</span>
          </div>
          <div
            className="progress-track"
            role="progressbar"
            aria-valuenow={progressPct}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div className="progress-fill" style={{ width: `${progressPct}%` }} />
          </div>
          <span className="metric-hint">
            {member.tierPointsToNext > 0
              ? `${member.tierPointsToNext.toLocaleString()} points needed to advance`
              : 'Highest tier achieved for qualifying period'}
          </span>
        </div>
      </div>

      {/* Ledger & Activity Section */}
      <div className="activity-section">
        <div className="activity-header">
          <h3 className="activity-title">
            Flight Activity & Miles Ledger {isDetailLoading ? '(Refreshing...)' : ''}
          </h3>
          <div className="sub-tab-group" role="tablist" aria-label="Ledger views">
            <button
              type="button"
              role="tab"
              aria-selected={activeSubTab === 'flights'}
              className={`sub-tab-btn ${activeSubTab === 'flights' ? 'sub-tab-active' : ''}`}
              onClick={() => setActiveSubTab('flights')}
            >
              Flight History ({flights.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeSubTab === 'transactions'}
              className={`sub-tab-btn ${activeSubTab === 'transactions' ? 'sub-tab-active' : ''}`}
              onClick={() => setActiveSubTab('transactions')}
            >
              Transactions ({transactions.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeSubTab === 'claims'}
              className={`sub-tab-btn ${activeSubTab === 'claims' ? 'sub-tab-active' : ''}`}
              onClick={() => setActiveSubTab('claims')}
            >
              Claims ({claims.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeSubTab === 'redemptions'}
              className={`sub-tab-btn ${activeSubTab === 'redemptions' ? 'sub-tab-active' : ''}`}
              onClick={() => setActiveSubTab('redemptions')}
            >
              Redemptions ({redemptions.length})
            </button>
          </div>
        </div>

        {activeSubTab === 'flights' && (
          <div className="table-responsive">
            {flights.length === 0 ? (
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
                  {flights.map((flight) => (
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
        )}

        {activeSubTab === 'transactions' && (
          <div className="table-responsive">
            {transactions.length === 0 ? (
              <div className="empty-table-state">
                <p>No mileage ledger transactions recorded yet.</p>
              </div>
            ) : (
              <table className="corporate-table" aria-label="Miles Transaction Ledger">
                <thead>
                  <tr>
                    <th scope="col">Transaction ID</th>
                    <th scope="col">Date</th>
                    <th scope="col">Type</th>
                    <th scope="col">Description</th>
                    <th scope="col" className="text-right">Miles</th>
                    <th scope="col" className="text-right">Balance After</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((txn) => (
                    <tr key={txn.id}>
                      <td className="font-mono">{txn.transactionCode}</td>
                      <td>{String(txn.date).slice(0, 10)}</td>
                      <td>
                        <span className="redemption-type-badge">{txn.type}</span>
                      </td>
                      <td>{txn.description}</td>
                      <td
                        className={`text-right font-mono ${
                          txn.milesDelta >= 0 ? 'text-positive' : 'text-deduction'
                        }`}
                      >
                        {txn.milesDelta >= 0
                          ? `+${txn.milesDelta.toLocaleString()}`
                          : txn.milesDelta.toLocaleString()}
                      </td>
                      <td className="text-right font-mono">{txn.balanceAfter.toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {activeSubTab === 'claims' && (
          <div className="table-responsive">
            {claims.length === 0 ? (
              <div className="empty-table-state">
                <p>No missing miles claims filed for this member.</p>
              </div>
            ) : (
              <table className="corporate-table" aria-label="Member Missing Miles Claims">
                <thead>
                  <tr>
                    <th scope="col">Claim ID</th>
                    <th scope="col">Flight</th>
                    <th scope="col">Route</th>
                    <th scope="col">Flight Date</th>
                    <th scope="col" className="text-right">Requested</th>
                    <th scope="col">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {claims.map((c) => (
                    <tr key={c.id}>
                      <td className="font-mono">{c.claimCode}</td>
                      <td className="font-semibold">{c.flightNumber}</td>
                      <td>
                        <span className="route-indicator">
                          {c.origin} <ArrowRight size={12} aria-hidden="true" /> {c.destination}
                        </span>
                      </td>
                      <td>{c.flightDate}</td>
                      <td className="text-right font-mono">{c.milesRequested.toLocaleString()}</td>
                      <td>
                        <span className={`claim-status-badge claim-${c.status.toLowerCase()}`}>{c.status}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {activeSubTab === 'redemptions' && (
          <div className="table-responsive">
            {redemptions.length === 0 ? (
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
                  {redemptions.map((red) => (
                    <tr key={red.id}>
                      <td>{red.date}</td>
                      <td>
                        <span className="redemption-type-badge">{red.type}</span>
                      </td>
                      <td>{red.description}</td>
                      <td className="text-right font-mono text-deduction">-{red.milesDeducted.toLocaleString()}</td>
                      <td>
                        <span className={`claim-status-badge claim-${red.status.toLowerCase()}`}>
                          {red.status}
                        </span>
                      </td>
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
