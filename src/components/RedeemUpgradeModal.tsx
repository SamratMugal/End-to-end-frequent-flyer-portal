import React from 'react'
import type { FrequentFlyerMember } from '../types'
import { X, CreditCard, Award, Coffee, Luggage } from 'lucide-react'

interface RedeemUpgradeModalProps {
  isOpen: boolean
  member: FrequentFlyerMember | null
  onClose: () => void
  onRedeem: (
    memberId: string,
    type: 'Upgrade' | 'Lounge Pass' | 'Excess Baggage',
    description: string,
    milesCost: number
  ) => void
}

interface UpgradeOption {
  id: string
  title: string
  buttonText: string
  category: 'Upgrade' | 'Lounge Pass' | 'Excess Baggage'
  description: string
  milesCost: number
  icon: React.ReactNode
}

export const RedeemUpgradeModal: React.FC<RedeemUpgradeModalProps> = ({
  isOpen,
  member,
  onClose,
  onRedeem,
}) => {
  if (!isOpen || !member) return null

  const upgradeOptions: UpgradeOption[] = [
    {
      id: 'biz-up',
      title: 'Business Class Cabin Upgrade',
      buttonText: 'Redeem Business Class Upgrade',
      category: 'Upgrade',
      description: 'Upgrade one confirmed Economy segment to Business class lie-flat seat.',
      milesCost: 25000,
      icon: <Award size={18} />,
    },
    {
      id: 'prem-up',
      title: 'Premium Economy Seat Upgrade',
      buttonText: 'Redeem Premium Economy Upgrade',
      category: 'Upgrade',
      description: 'Extra legroom, priority boarding, and enhanced dining on long-haul routes.',
      milesCost: 15000,
      icon: <Award size={18} />,
    },
    {
      id: 'lounge-pass',
      title: 'International Flagship Lounge Access',
      buttonText: 'Redeem International Lounge Pass',
      category: 'Lounge Pass',
      description: 'Single-entry lounge voucher for departure or transit hubs.',
      milesCost: 5000,
      icon: <Coffee size={18} />,
    },
    {
      id: 'bag-allowance',
      title: 'Additional Checked Baggage (23kg)',
      buttonText: 'Redeem Extra Baggage Allowance',
      category: 'Excess Baggage',
      description: 'One complimentary additional piece of standard luggage.',
      milesCost: 3000,
      icon: <Luggage size={18} />,
    },
  ]

  const handleSelect = (option: UpgradeOption) => {
    onRedeem(member.id, option.category, option.title, option.milesCost)
    onClose()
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
          Member: <strong>{member.firstName} {member.lastName}</strong> ({member.ffNumber}) | Current Balance: <strong>{member.availableMiles.toLocaleString()} Miles</strong>
        </div>

        <div className="redeem-catalog" role="list" aria-label="Available Upgrade Options">
          {upgradeOptions.map((opt) => {
            const hasSufficientMiles = member.availableMiles >= opt.milesCost
            return (
              <div
                key={opt.id}
                className={`redeem-card ${!hasSufficientMiles ? 'redeem-card-disabled' : ''}`}
                role="listitem"
              >
                <div className="redeem-card-info">
                  <div className="redeem-card-top">
                    <span className="redeem-card-icon" aria-hidden="true">
                      {opt.icon}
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
                    disabled={!hasSufficientMiles}
                    onClick={() => handleSelect(opt)}
                    aria-label={opt.buttonText}
                  >
                    {opt.buttonText}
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
