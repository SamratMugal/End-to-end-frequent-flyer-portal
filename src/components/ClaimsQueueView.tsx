import React, { useState } from 'react'
import { ArrowRight, CheckCircle, XCircle, Plus, AlertTriangle } from 'lucide-react'
import type { CabinClass, FrequentFlyerMember, MilesClaimRecord } from '../types'
import type { CreditFlightPayload } from '../hooks/useFrequentFlyerStore'

interface ClaimsQueueViewProps {
  claims: MilesClaimRecord[]
  members: FrequentFlyerMember[]
  onSubmitClaim: (memberId: string, payload: CreditFlightPayload) => Promise<{ success: boolean; error?: string }>
  onReviewClaim: (claimId: string, decision: 'Approved' | 'Rejected', notes?: string) => Promise<boolean>
}

const getTodayDate = () => new Date().toISOString().slice(0, 10)

export const ClaimsQueueView: React.FC<ClaimsQueueViewProps> = ({
  claims,
  members,
  onSubmitClaim,
  onReviewClaim,
}) => {
  const [statusFilter, setStatusFilter] = useState<'All' | 'Pending' | 'Approved' | 'Rejected'>('All')
  const [memberId, setMemberId] = useState<string>(members[0]?.id ?? '')
  const [flightNumber, setFlightNumber] = useState('')
  const [origin, setOrigin] = useState('')
  const [destination, setDestination] = useState('')
  const [flightDate, setFlightDate] = useState(getTodayDate)
  const [cabinClass, setCabinClass] = useState<CabinClass>('Economy')
  const [milesEarned, setMilesEarned] = useState(2500)
  const [notes, setNotes] = useState('')
  const [formError, setFormError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const activeMemberId = memberId || members[0]?.id || ''

  const filteredClaims = claims.filter((c) => {
    if (statusFilter === 'All') return true
    return c.status === statusFilter
  })

  const handleCreateClaim = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!activeMemberId) {
      setFormError('Select a registered frequent flyer member.')
      return
    }
    if (!flightNumber.trim() || !origin.trim() || !destination.trim()) {
      setFormError('Flight number, origin, and destination are required.')
      return
    }
    if (origin.trim().toUpperCase() === destination.trim().toUpperCase()) {
      setFormError('Origin and destination airports cannot be the same.')
      return
    }
    if (milesEarned <= 0) {
      setFormError('Requested miles must be greater than zero.')
      return
    }

    setFormError(null)
    setIsSubmitting(true)
    try {
      const res = await onSubmitClaim(activeMemberId, {
        flightNumber,
        origin,
        destination,
        flightDate,
        cabinClass,
        milesEarned,
        notes,
      })
      if (!res.success) {
        setFormError(res.error || 'Failed to submit claim.')
        return
      }
      setFlightNumber('')
      setOrigin('')
      setDestination('')
      setNotes('')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="overview-container" role="region" aria-label="Missing Miles Claims Queue">
      <div className="section-page-header">
        <div>
          <h2 className="section-page-title">Missing Miles Claims Management</h2>
          <p className="section-page-subtitle">
            Submit retroactive flight credit claims with duplicate detection and approve or reject pending requests.
          </p>
        </div>
      </div>

      {/* Submit New Claim Form */}
      <div className="policy-card">
        <h3 className="section-title">Submit Missing Miles Claim</h3>
        <p className="section-desc">
          Duplicate claims for an already credited flight or an active claim on the same flight number and date are automatically blocked.
        </p>

        {formError && (
          <div className="form-alert-error" role="alert">
            <AlertTriangle size={16} aria-hidden="true" />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={handleCreateClaim} className="inline-grid-form">
          <div className="form-grid-3">
            <div className="form-group">
              <label htmlFor="queue-member-select" className="form-label">
                Member <span className="text-required">*</span>
              </label>
              <select
                id="queue-member-select"
                className="form-select"
                value={activeMemberId}
                onChange={(e) => setMemberId(e.target.value)}
                required
              >
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.firstName} {m.lastName} ({m.ffNumber})
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="queue-flight-number" className="form-label">
                Flight Number <span className="text-required">*</span>
              </label>
              <input
                id="queue-flight-number"
                type="text"
                className="form-input"
                value={flightNumber}
                onChange={(e) => setFlightNumber(e.target.value.toUpperCase())}
                placeholder="BA-295"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="queue-flight-date" className="form-label">
                Flight Date <span className="text-required">*</span>
              </label>
              <input
                id="queue-flight-date"
                type="date"
                className="form-input"
                value={flightDate}
                onChange={(e) => setFlightDate(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-grid-4">
            <div className="form-group">
              <label htmlFor="queue-origin" className="form-label">
                Origin <span className="text-required">*</span>
              </label>
              <input
                id="queue-origin"
                type="text"
                maxLength={4}
                className="form-input"
                value={origin}
                onChange={(e) => setOrigin(e.target.value.toUpperCase())}
                placeholder="LHR"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="queue-destination" className="form-label">
                Destination <span className="text-required">*</span>
              </label>
              <input
                id="queue-destination"
                type="text"
                maxLength={4}
                className="form-input"
                value={destination}
                onChange={(e) => setDestination(e.target.value.toUpperCase())}
                placeholder="ORD"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="queue-cabin" className="form-label">
                Cabin Class
              </label>
              <select
                id="queue-cabin"
                className="form-select"
                value={cabinClass}
                onChange={(e) => setCabinClass(e.target.value as CabinClass)}
              >
                <option value="Economy">Economy</option>
                <option value="Premium Economy">Premium Economy</option>
                <option value="Business">Business</option>
                <option value="First">First</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="queue-miles" className="form-label">
                Miles Requested <span className="text-required">*</span>
              </label>
              <input
                id="queue-miles"
                type="number"
                min={1}
                className="form-input"
                value={milesEarned}
                onChange={(e) => setMilesEarned(Number(e.target.value))}
                required
              />
            </div>
          </div>

          <div className="form-inline-action-row">
            <div className="form-group flex-1">
              <label htmlFor="queue-notes" className="form-label">
                Verification Reference (Optional)
              </label>
              <input
                id="queue-notes"
                type="text"
                className="form-input"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Boarding pass or e-ticket PNR reference"
              />
            </div>
            <button type="submit" className="btn-primary" disabled={isSubmitting}>
              <Plus size={15} aria-hidden="true" />
              <span>{isSubmitting ? 'Submitting...' : 'Submit Claim'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Claims Queue Table */}
      <div className="policy-card">
        <div className="activity-header">
          <h3 className="section-title">Claims Review Ledger ({filteredClaims.length})</h3>
          <div className="sub-tab-group" role="tablist" aria-label="Filter claims by status">
            {(['All', 'Pending', 'Approved', 'Rejected'] as const).map((status) => (
              <button
                key={status}
                type="button"
                role="tab"
                aria-selected={statusFilter === status}
                className={`sub-tab-btn ${statusFilter === status ? 'sub-tab-active' : ''}`}
                onClick={() => setStatusFilter(status)}
              >
                {status}
              </button>
            ))}
          </div>
        </div>

        <div className="table-responsive">
          {filteredClaims.length === 0 ? (
            <div className="empty-table-state">
              <p>No missing miles claims match the selected status filter.</p>
            </div>
          ) : (
            <table className="corporate-table" aria-label="Missing Miles Claims Queue">
              <thead>
                <tr>
                  <th scope="col">Claim Code</th>
                  <th scope="col">Member</th>
                  <th scope="col">Flight & Route</th>
                  <th scope="col">Flight Date</th>
                  <th scope="col" className="text-right">Miles</th>
                  <th scope="col">Status</th>
                  <th scope="col" className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredClaims.map((claim) => (
                  <tr key={claim.id}>
                    <td className="font-mono">{claim.claimCode}</td>
                    <td>
                      <div className="font-semibold">{claim.memberName}</div>
                      <div className="text-muted font-mono">{claim.ffNumber}</div>
                    </td>
                    <td>
                      <div className="font-semibold">{claim.flightNumber} ({claim.cabinClass})</div>
                      <div className="route-indicator">
                        {claim.origin} <ArrowRight size={12} aria-hidden="true" /> {claim.destination}
                      </div>
                    </td>
                    <td>{claim.flightDate}</td>
                    <td className="text-right font-mono">{claim.milesRequested.toLocaleString()}</td>
                    <td>
                      <span className={`claim-status-badge claim-${claim.status.toLowerCase()}`}>
                        {claim.status}
                      </span>
                    </td>
                    <td className="text-right">
                      {claim.status === 'Pending' ? (
                        <div className="table-action-group">
                          <button
                            type="button"
                            className="btn-primary btn-sm"
                            onClick={() => void onReviewClaim(claim.id, 'Approved', 'Approved by staff terminal')}
                            aria-label={`Approve claim ${claim.claimCode}`}
                          >
                            <CheckCircle size={13} aria-hidden="true" />
                            <span>Approve</span>
                          </button>
                          <button
                            type="button"
                            className="btn-secondary btn-sm"
                            onClick={() => void onReviewClaim(claim.id, 'Rejected', 'Flight record unverified')}
                            aria-label={`Reject claim ${claim.claimCode}`}
                          >
                            <XCircle size={13} aria-hidden="true" />
                            <span>Reject</span>
                          </button>
                        </div>
                      ) : (
                        <span className="text-muted">Reviewed</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  )
}
