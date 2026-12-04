import React, { useState } from 'react'
import { Award, Coffee, Luggage, AlertTriangle } from 'lucide-react'
import type { FrequentFlyerMember, RedemptionRecord, RewardOption } from '../types'

interface RedemptionsViewProps {
  rewards: RewardOption[]
  redemptions: RedemptionRecord[]
  members: FrequentFlyerMember[]
  onRedeem: (memberId: string, rewardId: string, notes?: string) => Promise<{ success: boolean; error?: string }>
  onUpdateStatus: (redemptionId: string, status: RedemptionRecord['status']) => Promise<boolean>
}

export const RedemptionsView: React.FC<RedemptionsViewProps> = ({
  rewards,
  redemptions,
  members,
  onRedeem,
  onUpdateStatus,
}) => {
  const [selectedMemberId, setSelectedMemberId] = useState<string>(members[0]?.id ?? '')
  const [selectedRewardId, setSelectedRewardId] = useState<string>(rewards[0]?.id ?? '')
  const [notes, setNotes] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const activeMemberId = selectedMemberId || members[0]?.id || ''
  const activeRewardId = selectedRewardId || rewards[0]?.id || ''
  const activeMember = members.find((m) => m.id === activeMemberId)
  const activeReward = rewards.find((r) => r.id === activeRewardId)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!activeMemberId || !activeRewardId) {
      setError('Select a member and reward option.')
      return
    }
    setError(null)
    setIsSubmitting(true)
    try {
      const res = await onRedeem(activeMemberId, activeRewardId, notes.trim() || undefined)
      if (!res.success) {
        setError(res.error || 'Redemption failed.')
        return
      }
      setNotes('')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="overview-container" role="region" aria-label="Rewards Catalog and Redemption Requests">
      <div className="section-page-header">
        <div>
          <h2 className="section-page-title">Rewards Catalog & Redemption Processing</h2>
          <p className="section-page-subtitle">
            Demonstration reward values verified atomically against PostgreSQL member mileage balances.
          </p>
        </div>
      </div>

      {/* Rewards Catalog Cards */}
      <div className="rewards-catalog-grid">
        {rewards.map((reward) => (
          <div key={reward.id} className="policy-card reward-catalog-tile">
            <div className="reward-tile-header">
              <span className="redeem-card-icon" aria-hidden="true">
                {reward.category === 'Lounge Pass' ? (
                  <Coffee size={18} />
                ) : reward.category === 'Excess Baggage' ? (
                  <Luggage size={18} />
                ) : (
                  <Award size={18} />
                )}
              </span>
              <span className="redemption-type-badge">{reward.category}</span>
            </div>
            <h3 className="reward-tile-title">{reward.title}</h3>
            <p className="reward-tile-desc">{reward.description}</p>
            <div className="reward-tile-cost">
              <span className="cost-num">{reward.milesCost.toLocaleString()}</span>
              <span className="cost-label">Miles</span>
            </div>
          </div>
        ))}
      </div>

      {/* Process New Redemption */}
      <div className="policy-card">
        <h3 className="section-title">Issue Reward Redemption</h3>
        {activeMember && (
          <p className="section-desc">
            Selected Member Balance: <strong>{activeMember.availableMiles.toLocaleString()} Miles</strong>
            {activeReward ? ` | Required: ${activeReward.milesCost.toLocaleString()} Miles` : ''}
          </p>
        )}

        {error && (
          <div className="form-alert-error" role="alert">
            <AlertTriangle size={16} aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="inline-grid-form">
          <div className="form-grid-3">
            <div className="form-group">
              <label htmlFor="redeem-view-member" className="form-label">
                Frequent Flyer Member
              </label>
              <select
                id="redeem-view-member"
                className="form-select"
                value={activeMemberId}
                onChange={(e) => setSelectedMemberId(e.target.value)}
              >
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.firstName} {m.lastName} ({m.ffNumber}) - {m.availableMiles.toLocaleString()} mi
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="redeem-view-reward" className="form-label">
                Reward Option
              </label>
              <select
                id="redeem-view-reward"
                className="form-select"
                value={activeRewardId}
                onChange={(e) => setSelectedRewardId(e.target.value)}
              >
                {rewards.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.title} ({r.milesCost.toLocaleString()} Miles)
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="redeem-view-notes" className="form-label">
                PNR / Segment Reference
              </label>
              <input
                id="redeem-view-notes"
                type="text"
                className="form-input"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Optional PNR or flight code"
              />
            </div>
          </div>

          <div className="form-inline-end">
            <button type="submit" className="btn-primary" disabled={isSubmitting}>
              {isSubmitting ? 'Validating Balance...' : 'Process Redemption'}
            </button>
          </div>
        </form>
      </div>

      {/* Redemption History Table */}
      <div className="policy-card">
        <h3 className="section-title">Redemption Requests Ledger ({redemptions.length})</h3>
        <div className="table-responsive">
          {redemptions.length === 0 ? (
            <div className="empty-table-state">
              <p>No reward redemptions recorded yet.</p>
            </div>
          ) : (
            <table className="corporate-table" aria-label="All Redemption Requests">
              <thead>
                <tr>
                  <th scope="col">Request ID</th>
                  <th scope="col">Date</th>
                  <th scope="col">Member</th>
                  <th scope="col">Reward</th>
                  <th scope="col" className="text-right">Miles Deducted</th>
                  <th scope="col">Status</th>
                  <th scope="col">Update Status</th>
                </tr>
              </thead>
              <tbody>
                {redemptions.map((red) => (
                  <tr key={red.id}>
                    <td className="font-mono">{red.requestCode || red.id.slice(0, 8)}</td>
                    <td>{red.date}</td>
                    <td>
                      <div className="font-semibold">{red.memberName}</div>
                      <div className="text-muted font-mono">{red.ffNumber}</div>
                    </td>
                    <td>
                      <div>{red.rewardTitle || red.description}</div>
                      <span className="redemption-type-badge">{red.type}</span>
                    </td>
                    <td className="text-right font-mono text-deduction">
                      -{red.milesDeducted.toLocaleString()}
                    </td>
                    <td>
                      <span className={`claim-status-badge claim-${red.status.toLowerCase()}`}>
                        {red.status}
                      </span>
                    </td>
                    <td>
                      <select
                        className="filter-select"
                        aria-label={`Status for redemption ${red.requestCode || red.id}`}
                        value={red.status}
                        disabled={red.status === 'Cancelled'}
                        onChange={(e) =>
                          void onUpdateStatus(red.id, e.target.value as RedemptionRecord['status'])
                        }
                      >
                        <option value="Pending">Pending</option>
                        <option value="Approved">Approved</option>
                        <option value="Completed">Completed</option>
                        <option value="Cancelled" disabled={red.status === 'Completed'}>
                          Cancelled (Refund)
                        </option>
                      </select>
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
