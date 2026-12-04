import React, { useState } from 'react'
import { UserPlus, AlertTriangle } from 'lucide-react'
import type { StaffRole, StaffUser } from '../types'
import type { CreateStaffPayload } from '../hooks/useFrequentFlyerStore'
import { isValidEmail } from '../utils/sanitize'

interface StaffManagementViewProps {
  staffList: StaffUser[]
  currentUserId: string
  onCreateStaff: (payload: CreateStaffPayload) => Promise<{ success: boolean; error?: string }>
  onUpdateStaff: (
    staffId: string,
    updates: Partial<Pick<StaffUser, 'role' | 'department' | 'isActive'>>
  ) => Promise<boolean>
}

export const StaffManagementView: React.FC<StaffManagementViewProps> = ({
  staffList,
  currentUserId,
  onCreateStaff,
  onUpdateStaff,
}) => {
  const [formData, setFormData] = useState<CreateStaffPayload>({
    fullName: '',
    email: '',
    password: '',
    role: 'staff',
    department: 'Airport Terminal Desk',
  })
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.fullName.trim() || !isValidEmail(formData.email)) {
      setError('Provide a valid full name and staff email address.')
      return
    }
    if (formData.password.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }

    setError(null)
    setIsSubmitting(true)
    try {
      const res = await onCreateStaff(formData)
      if (!res.success) {
        setError(res.error || 'Failed to create staff account.')
        return
      }
      setFormData({
        fullName: '',
        email: '',
        password: '',
        role: 'staff',
        department: 'Airport Terminal Desk',
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="overview-container" role="region" aria-label="Staff Account Management">
      <div className="section-page-header">
        <div>
          <h2 className="section-page-title">Airline Staff & Administrator Accounts</h2>
          <p className="section-page-subtitle">
            Provision terminal operator accounts, assign role-based permissions, and manage active access.
          </p>
        </div>
      </div>

      {/* Create Staff Form */}
      <div className="policy-card">
        <h3 className="section-title">Provision New Staff Account</h3>
        {error && (
          <div className="form-alert-error" role="alert">
            <AlertTriangle size={16} aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="inline-grid-form">
          <div className="form-grid-3">
            <div className="form-group">
              <label htmlFor="staff-full-name" className="form-label">
                Full Name <span className="text-required">*</span>
              </label>
              <input
                id="staff-full-name"
                type="text"
                className="form-input"
                value={formData.fullName}
                onChange={(e) => setFormData((prev) => ({ ...prev, fullName: e.target.value }))}
                placeholder="Jordan Blake"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="staff-email" className="form-label">
                Corporate Email <span className="text-required">*</span>
              </label>
              <input
                id="staff-email"
                type="email"
                className="form-input"
                value={formData.email}
                onChange={(e) => setFormData((prev) => ({ ...prev, email: e.target.value }))}
                placeholder="jordan.blake@skyline-airways.test"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="staff-password" className="form-label">
                Temporary Password <span className="text-required">*</span>
              </label>
              <input
                id="staff-password"
                type="password"
                minLength={8}
                className="form-input"
                value={formData.password}
                onChange={(e) => setFormData((prev) => ({ ...prev, password: e.target.value }))}
                placeholder="Minimum 8 characters"
                required
              />
            </div>
          </div>

          <div className="form-inline-action-row">
            <div className="form-group">
              <label htmlFor="staff-role" className="form-label">
                Access Role
              </label>
              <select
                id="staff-role"
                className="form-select"
                value={formData.role}
                onChange={(e) => setFormData((prev) => ({ ...prev, role: e.target.value as StaffRole }))}
              >
                <option value="staff">Floor Staff</option>
                <option value="admin">Administrator</option>
              </select>
            </div>

            <div className="form-group flex-1">
              <label htmlFor="staff-department" className="form-label">
                Department / Desk
              </label>
              <input
                id="staff-department"
                type="text"
                className="form-input"
                value={formData.department}
                onChange={(e) => setFormData((prev) => ({ ...prev, department: e.target.value }))}
                placeholder="Gate Operations Desk"
                required
              />
            </div>

            <button type="submit" className="btn-primary" disabled={isSubmitting}>
              <UserPlus size={15} aria-hidden="true" />
              <span>{isSubmitting ? 'Creating...' : 'Create Staff Account'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Staff Directory Table */}
      <div className="policy-card">
        <h3 className="section-title">Registered Staff Directory ({staffList.length})</h3>
        <div className="table-responsive">
          <table className="corporate-table" aria-label="Staff Accounts Directory">
            <thead>
              <tr>
                <th scope="col">Staff Code</th>
                <th scope="col">Name & Email</th>
                <th scope="col">Department</th>
                <th scope="col">Role</th>
                <th scope="col">Status</th>
                <th scope="col">Last Login</th>
                <th scope="col" className="text-right">Access Control</th>
              </tr>
            </thead>
            <tbody>
              {staffList.map((s) => {
                const isSelf = s.id === currentUserId
                return (
                  <tr key={s.id}>
                    <td className="font-mono">{s.staffCode}</td>
                    <td>
                      <div className="font-semibold">{s.fullName}</div>
                      <div className="text-muted">{s.email}</div>
                    </td>
                    <td>{s.department}</td>
                    <td>
                      <select
                        className="filter-select"
                        aria-label={`Role for ${s.fullName}`}
                        value={s.role}
                        disabled={isSelf}
                        onChange={(e) => void onUpdateStaff(s.id, { role: e.target.value as StaffRole })}
                      >
                        <option value="staff">Staff</option>
                        <option value="admin">Admin</option>
                      </select>
                    </td>
                    <td>
                      <span className={`claim-status-badge ${s.isActive ? 'claim-approved' : 'claim-rejected'}`}>
                        {s.isActive ? 'Active' : 'Disabled'}
                      </span>
                    </td>
                    <td>{s.lastLoginAt ? String(s.lastLoginAt).slice(0, 16).replace('T', ' ') : 'Never'}</td>
                    <td className="text-right">
                      <button
                        type="button"
                        className="btn-secondary btn-sm"
                        disabled={isSelf}
                        onClick={() => void onUpdateStaff(s.id, { isActive: !s.isActive })}
                      >
                        {isSelf ? 'Current Session' : s.isActive ? 'Deactivate' : 'Reactivate'}
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
