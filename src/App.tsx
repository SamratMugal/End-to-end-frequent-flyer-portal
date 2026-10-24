import { useState } from 'react'
import { useFrequentFlyerStore } from './hooks/useFrequentFlyerStore'
import type { ActiveTab } from './types'
import { Header } from './components/Header'
import { NetworkStatusBanner } from './components/NetworkStatusBanner'
import { MemberSearch } from './components/MemberSearch'
import { MemberList } from './components/MemberList'
import { MemberDetail } from './components/MemberDetail'
import { EnrollMemberModal } from './components/EnrollMemberModal'
import { ClaimMilesModal } from './components/ClaimMilesModal'
import { RedeemUpgradeModal } from './components/RedeemUpgradeModal'
import { DomainSettings } from './components/DomainSettings'
import { PrivacyPolicy } from './components/PrivacyPolicy'
import { TermsConditions } from './components/TermsConditions'
import { CheckCircle2, AlertCircle } from 'lucide-react'
import './index.css'

const CURRENT_YEAR = new Date().getFullYear()

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard')
  const [isEnrollModalOpen, setIsEnrollModalOpen] = useState(false)
  const [isClaimModalOpen, setIsClaimModalOpen] = useState(false)
  const [isRedeemModalOpen, setIsRedeemModalOpen] = useState(false)

  const {
    members,
    filteredMembers,
    selectedMember,
    selectedMemberId,
    searchQuery,
    networkMode,
    isLoading,
    successNotification,
    errorMessage,
    setNetworkMode,
    handleSearchChange,
    selectMember,
    enrollMember,
    creditFlightMiles,
    redeemUpgrade,
  } = useFrequentFlyerStore()

  // Cycle network mode: Online -> Slow 3G -> Offline -> Online
  const handleToggleNetwork = () => {
    if (networkMode === 'Online') {
      setNetworkMode('Slow 3G')
    } else if (networkMode === 'Slow 3G') {
      setNetworkMode('Offline')
    } else {
      setNetworkMode('Online')
    }
  }

  return (
    <div className="portal-app">
      {/* Skip to Main Content Link for A11y */}
      <a href="#main-portal-content" className="skip-to-content-link">
        Skip to main content
      </a>

      {/* Corporate Header */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        networkMode={networkMode}
        onToggleNetwork={handleToggleNetwork}
        onOpenEnrollModal={() => setIsEnrollModalOpen(true)}
      />

      {/* Network Status Banner */}
      <NetworkStatusBanner mode={networkMode} />

      {/* Feedback Notifications */}
      {successNotification && (
        <div className="global-notification notification-success" role="status" aria-live="polite">
          <div className="notification-content">
            <CheckCircle2 size={16} aria-hidden="true" />
            <span>{successNotification}</span>
          </div>
        </div>
      )}

      {errorMessage && (
        <div className="global-notification notification-error" role="alert" aria-live="assertive">
          <div className="notification-content">
            <AlertCircle size={16} aria-hidden="true" />
            <span>{errorMessage}</span>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <main id="main-portal-content" className="portal-main-container">
        {activeTab === 'dashboard' && (
          <div className="dashboard-grid">
            {/* Left Column: Search & Member Roster */}
            <aside className="roster-panel" aria-label="Passenger Search and Roster">
              <MemberSearch
                value={searchQuery}
                onChange={handleSearchChange}
                isLoading={isLoading}
                totalCount={members.length}
                filteredCount={filteredMembers.length}
              />

              <MemberList
                members={filteredMembers}
                selectedMemberId={selectedMemberId}
                onSelectMember={selectMember}
                onOpenEnroll={() => setIsEnrollModalOpen(true)}
                searchQuery={searchQuery}
                onClearSearch={() => handleSearchChange('')}
              />
            </aside>

            {/* Right Column: Member Profile, Tier Progress & Ledger */}
            <section className="detail-panel" aria-label="Member Ledger Details">
              <MemberDetail
                member={selectedMember}
                onOpenClaim={() => setIsClaimModalOpen(true)}
                onOpenRedeem={() => setIsRedeemModalOpen(true)}
              />
            </section>
          </div>
        )}

        {activeTab === 'domain' && <DomainSettings />}

        {activeTab === 'privacy' && <PrivacyPolicy />}

        {activeTab === 'terms' && <TermsConditions />}
      </main>

      {/* Corporate Footer */}
      <footer className="corporate-footer" role="contentinfo">
        <div className="footer-container">
          <div className="footer-left">
            <p className="footer-copy">
              © {CURRENT_YEAR} Airline Global Operations. Internal floor staff terminal.
            </p>
            <p className="footer-subcopy">
              Host: loyalty.skyline-airways.com | Edge CDN Active | Version 4.1.0-prod
            </p>
          </div>

          <nav className="footer-links" aria-label="Footer Navigation">
            <button
              type="button"
              className="footer-link-btn"
              onClick={() => setActiveTab('privacy')}
              aria-label="View Privacy Policy"
            >
              Privacy Policy
            </button>
            <span className="footer-sep" aria-hidden="true">|</span>
            <button
              type="button"
              className="footer-link-btn"
              onClick={() => setActiveTab('terms')}
              aria-label="View Terms and Conditions"
            >
              Terms and Conditions
            </button>
            <span className="footer-sep" aria-hidden="true">|</span>
            <button
              type="button"
              className="footer-link-btn"
              onClick={() => setActiveTab('domain')}
              aria-label="View Domain Infrastructure"
            >
              Domain & Infrastructure
            </button>
          </nav>
        </div>
      </footer>

      {/* Modals */}
      <EnrollMemberModal
        isOpen={isEnrollModalOpen}
        onClose={() => setIsEnrollModalOpen(false)}
        onSubmit={enrollMember}
      />

      <ClaimMilesModal
        isOpen={isClaimModalOpen}
        member={selectedMember}
        onClose={() => setIsClaimModalOpen(false)}
        onSubmit={creditFlightMiles}
      />

      <RedeemUpgradeModal
        isOpen={isRedeemModalOpen}
        member={selectedMember}
        onClose={() => setIsRedeemModalOpen(false)}
        onRedeem={redeemUpgrade}
      />
    </div>
  )
}
