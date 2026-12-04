import React from 'react'
import type { FrequentFlyerMember } from '../types'
import { Award, User, ChevronRight, AlertCircle, Plus } from 'lucide-react'

interface MemberListProps {
  members: FrequentFlyerMember[]
  selectedMemberId: string | null
  onSelectMember: (id: string) => void
  onOpenEnroll: () => void
  searchQuery: string
  onClearSearch: () => void
  isLoading?: boolean
}

export const MemberList: React.FC<MemberListProps> = ({
  members,
  selectedMemberId,
  onSelectMember,
  onOpenEnroll,
  searchQuery,
  onClearSearch,
  isLoading = false,
}) => {
  if (isLoading && members.length === 0) {
    return (
      <div className="empty-state-card" role="status" aria-label="Loading members">
        <p className="empty-state-desc">Loading frequent flyer directory...</p>
      </div>
    )
  }

  if (members.length === 0) {
    return (
      <div className="empty-state-card" role="region" aria-label="No data found">
        <div className="empty-state-icon" aria-hidden="true">
          <AlertCircle size={32} />
        </div>
        <h3 className="empty-state-title">No data found</h3>
        <p className="empty-state-desc">
          No frequent flyer records match your search criteria "{searchQuery}".
        </p>
        <div className="empty-state-actions">
          <button
            type="button"
            className="btn-secondary"
            onClick={onClearSearch}
            aria-label="Reset search filter"
          >
            Reset Search
          </button>
          <button
            type="button"
            className="btn-primary"
            onClick={onOpenEnroll}
            aria-label="Enroll New Member Now"
          >
            <Plus size={16} aria-hidden="true" />
            <span>Enroll New Member</span>
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="member-list" role="feed" aria-label="Frequent Flyer Members Roster">
      {members.map((member) => {
        const isSelected = member.id === selectedMemberId
        return (
          <article
            key={member.id}
            className={`member-card ${isSelected ? 'member-card-selected' : ''}`}
            onClick={() => onSelectMember(member.id)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                onSelectMember(member.id)
              }
            }}
            tabIndex={0}
            role="button"
            aria-pressed={isSelected}
            aria-label={`Inspect ${member.firstName} ${member.lastName}, ${member.tier} Tier, Account ${member.ffNumber}`}
          >
            <div className="member-card-header">
              <div className="member-identity">
                <span className="member-avatar" aria-hidden="true">
                  <User size={16} />
                </span>
                <div>
                  <h3 className="member-name">{member.firstName} {member.lastName}</h3>
                  <span className="member-ff-number">{member.ffNumber}</span>
                </div>
              </div>
              <span className={`tier-badge tier-${member.tier.toLowerCase().replace(' ', '-')}`}>
                <Award size={12} aria-hidden="true" />
                {member.tier}
              </span>
            </div>

            <div className="member-card-details">
              <div className="detail-stat">
                <span className="detail-stat-label">Available Miles</span>
                <span className="detail-stat-val">{member.availableMiles.toLocaleString()}</span>
              </div>
              <div className="detail-stat">
                <span className="detail-stat-label">Home Base</span>
                <span className="detail-stat-val">{member.homeAirport}</span>
              </div>
              <div className="detail-stat">
                <span className="detail-stat-label">Status</span>
                <span className="detail-stat-val status-pill">{member.status}</span>
              </div>
            </div>

            <div className="member-card-footer">
              <span className="view-profile-hint">
                View Account Ledger
                <ChevronRight size={14} aria-hidden="true" />
              </span>
            </div>
          </article>
        )
      })}
    </div>
  )
}
