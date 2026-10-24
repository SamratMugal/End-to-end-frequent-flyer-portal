import React from 'react'
import { Plane, Globe, Shield, FileText, Wifi, WifiOff } from 'lucide-react'
import type { ActiveTab, NetworkMode } from '../types'

interface HeaderProps {
  activeTab: ActiveTab
  setActiveTab: (tab: ActiveTab) => void
  networkMode: NetworkMode
  onToggleNetwork: () => void
  onOpenEnrollModal: () => void
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  networkMode,
  onToggleNetwork,
  onOpenEnrollModal,
}) => {
  return (
    <header className="corporate-header" role="banner">
      <div className="header-container">
        {/* Brand identity */}
        <div className="brand-group">
          <div className="brand-icon-wrapper" aria-hidden="true">
            <Plane className="brand-icon" size={22} />
          </div>
          <div>
            <h1 className="brand-title">End-to-End Frequent Flyer Portal</h1>
            <p className="brand-subtitle">Floor Staff Operations & Passenger Loyalty Management</p>
          </div>
        </div>

        {/* Global Controls & Navigation */}
        <div className="header-actions">
          {/* Network Simulator Button */}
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

          {/* Action button */}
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

      {/* Navigation tabs */}
      <nav className="header-nav" aria-label="Main Navigation">
        <div className="nav-container">
          <button
            type="button"
            className={`nav-link ${activeTab === 'dashboard' ? 'nav-link-active' : ''}`}
            onClick={() => setActiveTab('dashboard')}
            aria-current={activeTab === 'dashboard' ? 'page' : undefined}
          >
            <Plane size={15} aria-hidden="true" />
            <span>Staff Dashboard</span>
          </button>

          <button
            type="button"
            className={`nav-link ${activeTab === 'domain' ? 'nav-link-active' : ''}`}
            onClick={() => setActiveTab('domain')}
            aria-current={activeTab === 'domain' ? 'page' : undefined}
          >
            <Globe size={15} aria-hidden="true" />
            <span>Domain & Infrastructure</span>
          </button>

          <button
            type="button"
            className={`nav-link ${activeTab === 'privacy' ? 'nav-link-active' : ''}`}
            onClick={() => setActiveTab('privacy')}
            aria-current={activeTab === 'privacy' ? 'page' : undefined}
          >
            <Shield size={15} aria-hidden="true" />
            <span>Privacy Policy</span>
          </button>

          <button
            type="button"
            className={`nav-link ${activeTab === 'terms' ? 'nav-link-active' : ''}`}
            onClick={() => setActiveTab('terms')}
            aria-current={activeTab === 'terms' ? 'page' : undefined}
          >
            <FileText size={15} aria-hidden="true" />
            <span>Terms and Conditions</span>
          </button>
        </div>
      </nav>
    </header>
  )
}
