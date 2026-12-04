import React, { useState } from 'react'
import type { FrequentFlyerMember, RewardOption } from '../types'
import { X, CreditCard, Award, Coffee, Luggage, AlertTriangle } from 'lucide-react'

interface RedeemUpgradeModalProps {
  isOpen: boolean
  member: FrequentFlyerMember | null
  rewards: RewardOption[]
  onClose: () => void
  onRedeem: (memberId: string, rewardId: string, notes?: string) => Promise<{ success: boolean; error?: string }>
}

function getRewardIcon(category: RewardOption['category']) {
  if (category === 'Lounge Pass') return <Coffee size={18} />
  if (category === 'Excess Baggage') return <Luggage size={18} />
  return <Award size={18} />
}

export const RedeemUpgradeModal: React.FC<RedeemUpgradeModalProps> = ({
  isOpen,
  member,
  rewards,
  onClose,
  onRedeem,
}) => {
  const [notes, setNotes] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [processingId, setProcessingId] = useState<string | null>(null)

  if (!isOpen || !member) return null

  const handleSelect = async (reward: RewardOption) => {
    setError(null)
    setProcessingId(reward.id)
    try {
      const result = await onRedeem(member.id, reward.id, notes.trim() || undefined)
      if (!result.success) {
        setError(result.error || 'Redemption failed.')
        return
      }
      setNotes('')
      onClose()
    } finally {
      setProcessingId(null)
    }
  }

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        className="modal-dialog modal-dialog-lg"
        role="dialog"
        aria-modal="true"
        aria-labelledby="redeem-modal-title"
      >
        <div className="modal-header">
          <div className="modal-header-title-group">
            <span className="modal-title-icon" aria-hidden="true">
              <CreditCard size={18} />
            </span>
            <h2 id="redeem-modal-title" className="modal-title">
              Process Miles Redemption & Upgrades
            </h2>
          </div>
          <button
            type="button"
            className="modal-close-btn"
            onClick={onClose}
            aria-label="Close redemption window"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="modal-beneficiary-bar">
          Member: <strong>{member.firstName} {member.lastName}</strong> ({member.ffNumber}) | Current Balance:{' '}
          <strong>{member.availableMiles.toLocaleString()} Miles</strong>
        </div>

        {error && (
          <div className="form-alert-error" role="alert">
            <AlertTriangle size={16} aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <div className="redeem-notes-row">
          <label htmlFor="redeem-notes-input" className="form-label">
            PNR / Flight Reference (Optional)
          </label>
          <input
            id="redeem-notes-input"
            type="text"
            className="form-input"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g. Booking PNR XK92LM or Flight BA-178"
          />
        </div>

        <div className="redeem-catalog" role="list" aria-label="Available Upgrade Options">
          {rewards.map((opt) => {
            const hasSufficientMiles = member.availableMiles >= opt.milesCost
            const isBusy = processingId === opt.id
            const buttonLabel = `Redeem ${opt.title}`
            return (
              <div
                key={opt.id}
                className={`redeem-card ${!hasSufficientMiles ? 'redeem-card-disabled' : ''}`}
                role="listitem"
              >
                <div className="redeem-card-info">
                  <div className="redeem-card-top">
                    <span className="redeem-card-icon" aria-hidden="true">
                      {getRewardIcon(opt.category)}
                    </span>
                    <div>
                      <h3 className="redeem-card-title">{opt.title}</h3>
                      <p className="redeem-card-desc">{opt.description}</p>
                    </div>
                  </div>
                </div>

                <div className="redeem-card-action">
                  <div className="redeem-cost">
                    <span className="cost-num">{opt.milesCost.toLocaleString()}</span>
                    <span className="cost-label">Miles</span>
                  </div>
                  <button
                    type="button"
                    className="btn-primary btn-sm"
                    disabled={!hasSufficientMiles || isBusy}
                    onClick={() => void handleSelect(opt)}
                    aria-label={buttonLabel}
                  >
                    {isBusy ? 'Processing...' : buttonLabel}
                  </button>
                </div>
              </div>
            )
          })}
        </div>

        <div className="modal-footer">
          <button
            type="button"
            className="btn-secondary"
            onClick={onClose}
            aria-label="Close modal"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  )
}
