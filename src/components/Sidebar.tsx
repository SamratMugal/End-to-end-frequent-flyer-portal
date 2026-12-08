import React from 'react'
import {
  BarChart3,
  Users,
  FileCheck2,
  Award,
  UserCog,
  Globe,
  Shield,
  FileText,
  LogOut,
  X,
} from 'lucide-react'
import type { ActiveTab, StaffUser } from '../types'

interface SidebarProps {
  activeTab: ActiveTab
  setActiveTab: (tab: ActiveTab) => void
  staffUser: StaffUser
  pendingClaimsCount: number
  onLogout: () => void
  isOpen: boolean
  onClose: () => void
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  staffUser,
  pendingClaimsCount,
  onLogout,
  isOpen,
  onClose,
}) => {
  const isAdmin = staffUser.role === 'admin'

  const handleNavigate = (tab: ActiveTab) => {
    setActiveTab(tab)
    onClose()
  }

  return (
    <>
      {isOpen && <div className="sidebar-backdrop" onClick={onClose} aria-hidden="true" />}
      <aside
        className={`portal-sidebar ${isOpen ? 'sidebar-open' : ''}`}
        aria-label="Primary Sidebar Navigation"
      >
        <div className="sidebar-mobile-header">
          <span className="sidebar-section-label">Operations Menu</span>
          <button
            type="button"
            className="sidebar-close-btn"
            onClick={onClose}
            aria-label="Close navigation menu"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Operations Sections">
          <div className="sidebar-group">
            <span className="sidebar-section-label">Operations</span>
            <button
              type="button"
              className={`sidebar-link ${activeTab === 'members' ? 'sidebar-link-active' : ''}`}
              onClick={() => handleNavigate('members')}
              aria-current={activeTab === 'members' ? 'page' : undefined}
            >
              <Users size={16} aria-hidden="true" />
              <span>Members & Ledger</span>
            </button>

            <button
              type="button"
              className={`sidebar-link ${activeTab === 'overview' ? 'sidebar-link-active' : ''}`}
              onClick={() => handleNavigate('overview')}
              aria-current={activeTab === 'overview' ? 'page' : undefined}
            >
              <BarChart3 size={16} aria-hidden="true" />
              <span>Dashboard & Reports</span>
            </button>

            <button
              type="button"
              className={`sidebar-link ${activeTab === 'claims' ? 'sidebar-link-active' : ''}`}
              onClick={() => handleNavigate('claims')}
              aria-current={activeTab === 'claims' ? 'page' : undefined}
            >
              <FileCheck2 size={16} aria-hidden="true" />
              <span>Missing Miles Claims</span>
              {pendingClaimsCount > 0 && (
                <span className="sidebar-count-badge" aria-label={`${pendingClaimsCount} pending claims`}>
                  {pendingClaimsCount}
                </span>
              )}
            </button>

            <button
              type="button"
              className={`sidebar-link ${activeTab === 'redemptions' ? 'sidebar-link-active' : ''}`}
              onClick={() => handleNavigate('redemptions')}
              aria-current={activeTab === 'redemptions' ? 'page' : undefined}
            >
              <Award size={16} aria-hidden="true" />
              <span>Rewards & Redemptions</span>
            </button>
          </div>

          {isAdmin && (
            <div className="sidebar-group">
              <span className="sidebar-section-label">Administration</span>
              <button
                type="button"
                className={`sidebar-link ${activeTab === 'staff' ? 'sidebar-link-active' : ''}`}
                onClick={() => handleNavigate('staff')}
                aria-current={activeTab === 'staff' ? 'page' : undefined}
              >
                <UserCog size={16} aria-hidden="true" />
                <span>Staff Accounts</span>
              </button>

              <button
                type="button"
                className={`sidebar-link ${activeTab === 'domain' ? 'sidebar-link-active' : ''}`}
                onClick={() => handleNavigate('domain')}
                aria-current={activeTab === 'domain' ? 'page' : undefined}
              >
                <Globe size={16} aria-hidden="true" />
                <span>Admin Settings & Domain</span>
              </button>
            </div>
          )}

          {!isAdmin && (
            <div className="sidebar-group">
              <span className="sidebar-section-label">Infrastructure</span>
              <button
                type="button"
                className={`sidebar-link ${activeTab === 'domain' ? 'sidebar-link-active' : ''}`}
                onClick={() => handleNavigate('domain')}
                aria-current={activeTab === 'domain' ? 'page' : undefined}
              >
                <Globe size={16} aria-hidden="true" />
                <span>Domain & Infrastructure</span>
              </button>
            </div>
          )}

          <div className="sidebar-group">
            <span className="sidebar-section-label">Compliance</span>
            <button
              type="button"
              className={`sidebar-link ${activeTab === 'privacy' ? 'sidebar-link-active' : ''}`}
              onClick={() => handleNavigate('privacy')}
              aria-current={activeTab === 'privacy' ? 'page' : undefined}
            >
              <Shield size={16} aria-hidden="true" />
              <span>Privacy Policy</span>
            </button>

            <button
              type="button"
              className={`sidebar-link ${activeTab === 'terms' ? 'sidebar-link-active' : ''}`}
              onClick={() => handleNavigate('terms')}
              aria-current={activeTab === 'terms' ? 'page' : undefined}
            >
              <FileText size={16} aria-hidden="true" />
              <span>Terms and Conditions</span>
            </button>
          </div>
        </nav>

        <div className="sidebar-user-footer">
          <div className="sidebar-user-meta">
            <div className="sidebar-user-name">{staffUser.fullName}</div>
            <div className="sidebar-user-sub">
              <span>{staffUser.staffCode}</span>
              <span className={`role-badge role-${staffUser.role}`}>
                {staffUser.role === 'admin' ? 'Administrator' : 'Floor Staff'}
              </span>
            </div>
            <div className="sidebar-user-dept">{staffUser.post || staffUser.department}</div>
            {staffUser.shift && (
              <div className="sidebar-user-dept">Shift: {staffUser.shift}</div>
            )}
          </div>

          <button
            type="button"
            className="btn-secondary sidebar-logout-btn"
            onClick={onLogout}
            aria-label="Sign Out"
          >
            <LogOut size={14} aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>
    </>
  )
}
