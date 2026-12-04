import React from 'react'
import { Plane, Wifi, WifiOff, Menu } from 'lucide-react'
import type { NetworkMode, StaffUser } from '../types'

interface HeaderProps {
  networkMode: NetworkMode
  onToggleNetwork: () => void
  onOpenEnrollModal: () => void
  onToggleSidebar: () => void
  staffUser: StaffUser
}

export const Header: React.FC<HeaderProps> = ({
  networkMode,
  onToggleNetwork,
  onOpenEnrollModal,
  onToggleSidebar,
  staffUser,
}) => {
  return (
    <header className="corporate-header" role="banner">
      <div className="header-container">
        <div className="brand-group">
          <button
            type="button"
            className="mobile-menu-btn"
            onClick={onToggleSidebar}
            aria-label="Toggle navigation menu"
          >
            <Menu size={20} aria-hidden="true" />
          </button>
          <div className="brand-icon-wrapper" aria-hidden="true">
            <Plane className="brand-icon" size={22} />
          </div>
          <div>
            <h1 className="brand-title">End-to-End Frequent Flyer Portal</h1>
            <p className="brand-subtitle">Floor Staff Operations & Passenger Loyalty Management</p>
          </div>
        </div>

        <div className="header-actions">
          <span className="header-operator-badge" aria-label={`Signed in as ${staffUser.fullName}`}>
            {staffUser.fullName} ({staffUser.role === 'admin' ? 'Admin' : 'Staff'})
          </span>

          <button
            type="button"
            className={`network-toggle-btn network-${networkMode.toLowerCase().replace(' ', '-')}`}
            onClick={onToggleNetwork}
            aria-label={`Network Mode: ${networkMode}. Click to cycle network connection simulation`}
            title="Toggle between Online, Slow 3G, and Offline network simulation"
          >
            {networkMode === 'Offline' ? (
              <WifiOff size={16} aria-hidden="true" />
            ) : (
              <Wifi size={16} aria-hidden="true" />
            )}
            <span>Network: {networkMode}</span>
          </button>

          <button
            type="button"
            className="btn-primary"
            onClick={onOpenEnrollModal}
            aria-label="Enroll New Member"
          >
            Enroll New Member
          </button>
        </div>
      </div>
    </header>
  )
}
