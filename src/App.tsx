import { useState } from 'react'
import { useAuth } from './hooks/useAuth'
import { useFrequentFlyerStore } from './hooks/useFrequentFlyerStore'
import type { ActiveTab, StaffUser } from './types'
import { Header } from './components/Header'
import { Sidebar } from './components/Sidebar'
import { LoginView } from './components/LoginView'
import { NetworkStatusBanner } from './components/NetworkStatusBanner'
import { AdminOverview } from './components/AdminOverview'
import { MemberSearch } from './components/MemberSearch'
import { MemberList } from './components/MemberList'
import { MemberDetail } from './components/MemberDetail'
import { ClaimsQueueView } from './components/ClaimsQueueView'
import { RedemptionsView } from './components/RedemptionsView'
import { StaffManagementView } from './components/StaffManagementView'
import { EnrollMemberModal } from './components/EnrollMemberModal'
import { ClaimMilesModal } from './components/ClaimMilesModal'
import { RedeemUpgradeModal } from './components/RedeemUpgradeModal'
import { DomainSettings } from './components/DomainSettings'
import { PrivacyPolicy } from './components/PrivacyPolicy'
import { TermsConditions } from './components/TermsConditions'
import { CheckCircle2, AlertCircle, ArrowLeft } from 'lucide-react'
import './index.css'

const CURRENT_YEAR = new Date().getFullYear()

interface AppProps {
  initialStaffUser?: StaffUser | null
}

export default function App({ initialStaffUser = null }: AppProps) {
  const {
    staffUser,
    isAuthenticated,
    isAuthChecking,
    authError,
    setAuthError,
    login,
    logout,
  } = useAuth(initialStaffUser)

  const [activeTab, setActiveTab] = useState<ActiveTab>('members')
  const [publicLegalPage, setPublicLegalPage] = useState<'privacy' | 'terms' | null>(null)
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)
  const [isEnrollModalOpen, setIsEnrollModalOpen] = useState(false)
  const [isClaimModalOpen, setIsClaimModalOpen] = useState(false)
  const [isRedeemModalOpen, setIsRedeemModalOpen] = useState(false)

  const {
    members,
    filteredMembers,
    selectedMember,
    selectedMemberId,
    rewards,
    claims,
    redemptions,
    reports,
    staffList,
    domainConfig,
    availableAirports,
    searchQuery,
    tierFilter,
    statusFilter,
    airportFilter,
    networkMode,
    isLoading,
    isDetailLoading,
    successNotification,
    errorMessage,
    setNetworkMode,
    handleSearchChange,
    setTierFilter,
    setStatusFilter,
    setAirportFilter,
    resetFilters,
    selectMember,
    enrollMember,
    updateMemberStatus,
    creditFlightMiles,
    submitMilesClaim,
    reviewMilesClaim,
    redeemReward,
    updateRedemptionStatus,
    createStaffAccount,
    updateStaffAccount,
    saveDomainConfig,
  } = useFrequentFlyerStore(isAuthenticated, staffUser?.role)

  const handleToggleNetwork = () => {
    if (networkMode === 'Online') {
      setNetworkMode('Slow 3G')
    } else if (networkMode === 'Slow 3G') {
      setNetworkMode('Offline')
    } else {
      setNetworkMode('Online')
    }
  }

  if (isAuthChecking) {
    return (
      <div className="login-shell">
        <div className="login-card">
          <p className="section-desc">Verifying staff terminal session...</p>
        </div>
      </div>
    )
  }

  if (!isAuthenticated || !staffUser) {
    if (publicLegalPage) {
      return (
        <div className="portal-app">
          <main className="portal-main-container">
            <div className="public-legal-topbar">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setPublicLegalPage(null)}
              >
                <ArrowLeft size={15} aria-hidden="true" />
                <span>Back to Staff Sign In</span>
              </button>
            </div>
            {publicLegalPage === 'privacy' ? <PrivacyPolicy /> : <TermsConditions />}
          </main>
        </div>
      )
    }

    return (
      <LoginView
        onLogin={login}
        authError={authError}
        onClearError={() => setAuthError(null)}
        onOpenLegalPage={(page) => setPublicLegalPage(page)}
      />
    )
  }

  const pendingClaimsCount = claims.filter((c) => c.status === 'Pending').length

  return (
    <div className="portal-app">
      <a href="#main-portal-content" className="skip-to-content-link">
        Skip to main content
      </a>

      <Header
        networkMode={networkMode}
        onToggleNetwork={handleToggleNetwork}
        onOpenEnrollModal={() => setIsEnrollModalOpen(true)}
        onToggleSidebar={() => setIsSidebarOpen((prev) => !prev)}
        staffUser={staffUser}
      />

      <NetworkStatusBanner mode={networkMode} />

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

      <div className="portal-workspace">
        <Sidebar
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          staffUser={staffUser}
          pendingClaimsCount={pendingClaimsCount}
          onLogout={() => void logout()}
          isOpen={isSidebarOpen}
          onClose={() => setIsSidebarOpen(false)}
        />

        <main id="main-portal-content" className="portal-main-container portal-main-with-sidebar">
          {activeTab === 'members' && (
            <div className="dashboard-grid">
              <aside className="roster-panel" aria-label="Passenger Search and Roster">
                <MemberSearch
                  value={searchQuery}
                  onChange={handleSearchChange}
                  tierFilter={tierFilter}
                  onTierFilterChange={setTierFilter}
                  statusFilter={statusFilter}
                  onStatusFilterChange={setStatusFilter}
                  airportFilter={airportFilter}
                  onAirportFilterChange={setAirportFilter}
                  availableAirports={availableAirports}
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
                  onClearSearch={resetFilters}
                  isLoading={isLoading}
                />
              </aside>

              <section className="detail-panel" aria-label="Member Ledger Details">
                <MemberDetail
                  member={selectedMember}
                  isDetailLoading={isDetailLoading}
                  onOpenClaim={() => setIsClaimModalOpen(true)}
                  onOpenRedeem={() => setIsRedeemModalOpen(true)}
                  onUpdateStatus={updateMemberStatus}
                />
              </section>
            </div>
          )}

          {activeTab === 'overview' && (
            <AdminOverview
              reports={reports}
              onSelectMember={(memberId) => {
                selectMember(memberId)
                setActiveTab('members')
              }}
              onNavigateClaims={() => setActiveTab('claims')}
            />
          )}

          {activeTab === 'claims' && (
            <ClaimsQueueView
              claims={claims}
              members={members}
              onSubmitClaim={submitMilesClaim}
              onReviewClaim={reviewMilesClaim}
            />
          )}

          {activeTab === 'redemptions' && (
            <RedemptionsView
              rewards={rewards}
              redemptions={redemptions}
              members={members}
              onRedeem={redeemReward}
              onUpdateStatus={updateRedemptionStatus}
            />
          )}

          {activeTab === 'staff' && staffUser.role === 'admin' && (
            <StaffManagementView
              staffList={staffList}
              currentUserId={staffUser.id}
              onCreateStaff={createStaffAccount}
              onUpdateStaff={updateStaffAccount}
            />
          )}

          {activeTab === 'domain' && (
            <DomainSettings
              domainConfig={domainConfig}
              userRole={staffUser.role}
              onSaveDomain={saveDomainConfig}
            />
          )}

          {activeTab === 'privacy' && <PrivacyPolicy />}

          {activeTab === 'terms' && <TermsConditions />}
        </main>
      </div>

      <footer className="corporate-footer" role="contentinfo">
        <div className="footer-container">
          <div className="footer-left">
            <p className="footer-copy">
              © {CURRENT_YEAR} Airline Global Operations. Internal floor staff terminal.
            </p>
            <p className="footer-subcopy">
              Host: {domainConfig.domain} | PostgreSQL Persistence Active | Version 5.0.0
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

      <EnrollMemberModal
        isOpen={isEnrollModalOpen}
        onClose={() => setIsEnrollModalOpen(false)}
        onSubmit={enrollMember}
      />

      <ClaimMilesModal
        isOpen={isClaimModalOpen}
        member={selectedMember}
        onClose={() => setIsClaimModalOpen(false)}
        onCreditImmediate={creditFlightMiles}
        onSubmitClaim={submitMilesClaim}
      />

      <RedeemUpgradeModal
        isOpen={isRedeemModalOpen}
        member={selectedMember}
        rewards={rewards}
        onClose={() => setIsRedeemModalOpen(false)}
        onRedeem={redeemReward}
      />
    </div>
  )
}
