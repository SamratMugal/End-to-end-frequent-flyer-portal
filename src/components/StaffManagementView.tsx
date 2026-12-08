import React, { useState } from 'react'
import { UserPlus, AlertTriangle, Users, DollarSign, Clock, CheckCircle2, Edit3 } from 'lucide-react'
import type { StaffRole, StaffShift, StaffUser } from '../types'
import type { CreateStaffPayload } from '../hooks/useFrequentFlyerStore'
import { isValidEmail } from '../utils/sanitize'

const SHIFT_OPTIONS: StaffShift[] = [
  'Morning (06:00-14:00)',
  'Afternoon (14:00-22:00)',
  'Night (22:00-06:00)',
  'Rotational',
]

interface StaffManagementViewProps {
  staffList: StaffUser[]
  currentUserId: string
  onCreateStaff: (payload: CreateStaffPayload) => Promise<{ success: boolean; error?: string }>
  onUpdateStaff: (
    staffId: string,
    updates: Partial<Pick<StaffUser, 'role' | 'department' | 'post' | 'shift' | 'monthlySalary' | 'isActive'>>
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
    post: 'Terminal Operations Agent',
    shift: 'Morning (06:00-14:00)',
    monthlySalary: 3800,
  })
  const [shiftFilter, setShiftFilter] = useState<string>('All')
  const [editingStaffId, setEditingStaffId] = useState<string | null>(null)
  const [editPost, setEditPost] = useState('')
  const [editSalary, setEditSalary] = useState<number>(0)
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const activeStaff = staffList.filter((s) => s.isActive !== false)
  const totalMonthlyPayroll = activeStaff.reduce((sum, s) => sum + (s.monthlySalary || 0), 0)
  const distinctShifts = new Set(activeStaff.map((s) => s.shift).filter(Boolean)).size

  const filteredStaff = staffList.filter((s) => {
    if (shiftFilter === 'All') return true
    return s.shift === shiftFilter
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.fullName.trim() || !isValidEmail(formData.email)) {
      setError('Provide a valid full name and staff email address.')
      return
    }
    if (!formData.post.trim()) {
      setError('Provide a staff post / job designation.')
      return
    }
    if (formData.monthlySalary < 0) {
      setError('Monthly salary cannot be negative.')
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
        post: 'Terminal Operations Agent',
        shift: 'Morning (06:00-14:00)',
        monthlySalary: 3800,
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const startEditing = (staff: StaffUser) => {
    setEditingStaffId(staff.id)
    setEditPost(staff.post || 'Terminal Operations Agent')
    setEditSalary(staff.monthlySalary || 0)
  }

  const saveStaffDetails = async (staffId: string) => {
    if (!editPost.trim() || editSalary < 0) return
    const ok = await onUpdateStaff(staffId, {
      post: editPost.trim(),
      monthlySalary: Number(editSalary),
    })
    if (ok) {
      setEditingStaffId(null)
    }
  }

  return (
    <div className="overview-container" role="region" aria-label="Staff Account Management">
      <div className="section-page-header">
        <div>
          <h2 className="section-page-title">Airline Staff Operations, Shifts & Payroll</h2>
          <p className="section-page-subtitle">
            Provision terminal operator accounts, assign posts, schedule shift coverage, and manage monthly compensation.
          </p>
        </div>
      </div>

      {/* Staff Summary Cards */}
      <div className="stats-cards-grid">
        <div className="stat-kpi-card">
          <div className="stat-kpi-top">
            <span className="stat-kpi-label">Active Staff Roster</span>
            <Users size={16} className="stat-kpi-icon" aria-hidden="true" />
          </div>
          <div className="stat-kpi-value">{activeStaff.length}</div>
          <span className="stat-kpi-hint">{staffList.length} total registered accounts</span>
        </div>

        <div className="stat-kpi-card">
          <div className="stat-kpi-top">
            <span className="stat-kpi-label">Monthly Staff Payroll</span>
            <DollarSign size={16} className="stat-kpi-icon text-positive" aria-hidden="true" />
          </div>
          <div className="stat-kpi-value">${totalMonthlyPayroll.toLocaleString()}</div>
          <span className="stat-kpi-hint">Active staff monthly salary commitment</span>
        </div>

        <div className="stat-kpi-card">
          <div className="stat-kpi-top">
            <span className="stat-kpi-label">Active Shift Coverage</span>
            <Clock size={16} className="stat-kpi-icon" aria-hidden="true" />
          </div>
          <div className="stat-kpi-value">{distinctShifts}</div>
          <span className="stat-kpi-hint">Scheduled operational shift windows</span>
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

          <div className="form-grid-4">
            <div className="form-group">
              <label htmlFor="staff-post" className="form-label">
                Post / Designation <span className="text-required">*</span>
              </label>
              <input
                id="staff-post"
                type="text"
                className="form-input"
                value={formData.post}
                onChange={(e) => setFormData((prev) => ({ ...prev, post: e.target.value }))}
                placeholder="Senior Gate Coordinator"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="staff-shift" className="form-label">
                Shift Schedule <span className="text-required">*</span>
              </label>
              <select
                id="staff-shift"
                className="form-select"
                value={formData.shift}
                onChange={(e) => setFormData((prev) => ({ ...prev, shift: e.target.value as StaffShift }))}
              >
                {SHIFT_OPTIONS.map((sh) => (
                  <option key={sh} value={sh}>
                    {sh}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="staff-salary" className="form-label">
                Monthly Salary (USD) <span className="text-required">*</span>
              </label>
              <input
                id="staff-salary"
                type="number"
                min={0}
                step={50}
                className="form-input"
                value={formData.monthlySalary}
                onChange={(e) => setFormData((prev) => ({ ...prev, monthlySalary: Number(e.target.value) }))}
                required
              />
            </div>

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
          </div>

          <div className="form-inline-action-row">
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
        <div className="activity-header">
          <h3 className="section-title">Registered Staff Directory ({filteredStaff.length})</h3>
          <div className="status-control-wrap">
            <label htmlFor="staff-shift-filter" className="sr-only">
              Filter staff by shift
            </label>
            <select
              id="staff-shift-filter"
              className="filter-select"
              value={shiftFilter}
              onChange={(e) => setShiftFilter(e.target.value)}
              aria-label="Filter staff by shift"
            >
              <option value="All">All Shifts</option>
              {SHIFT_OPTIONS.map((sh) => (
                <option key={sh} value={sh}>
                  {sh}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="table-responsive">
          <table className="corporate-table" aria-label="Staff Accounts Directory">
            <thead>
              <tr>
                <th scope="col">Staff Code</th>
                <th scope="col">Name & Email</th>
                <th scope="col">Post & Department</th>
                <th scope="col">Shift Schedule</th>
                <th scope="col" className="text-right">Monthly Salary</th>
                <th scope="col">Role</th>
                <th scope="col">Status</th>
                <th scope="col" className="text-right">Access Control</th>
              </tr>
            </thead>
            <tbody>
              {filteredStaff.map((s) => {
                const isSelf = s.id === currentUserId
                const isEditing = editingStaffId === s.id
                return (
                  <tr key={s.id}>
                    <td className="font-mono">{s.staffCode}</td>
                    <td>
                      <div className="font-semibold">{s.fullName}</div>
                      <div className="text-muted">{s.email}</div>
                    </td>
                    <td>
                      {isEditing ? (
                        <input
                          type="text"
                          className="form-input"
                          aria-label={`Edit post for ${s.fullName}`}
                          value={editPost}
                          onChange={(e) => setEditPost(e.target.value)}
                        />
                      ) : (
                        <>
                          <div className="font-semibold">{s.post || 'Terminal Operations Agent'}</div>
                          <div className="text-muted">{s.department}</div>
                        </>
                      )}
                    </td>
                    <td>
                      <select
                        className="filter-select"
                        aria-label={`Shift for ${s.fullName}`}
                        value={s.shift || 'Morning (06:00-14:00)'}
                        onChange={(e) => void onUpdateStaff(s.id, { shift: e.target.value as StaffShift })}
                      >
                        {SHIFT_OPTIONS.map((sh) => (
                          <option key={sh} value={sh}>
                            {sh}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="text-right font-mono">
                      {isEditing ? (
                        <input
                          type="number"
                          min={0}
                          className="form-input text-right"
                          aria-label={`Edit monthly salary for ${s.fullName}`}
                          value={editSalary}
                          onChange={(e) => setEditSalary(Number(e.target.value))}
                        />
                      ) : (
                        `$${(s.monthlySalary ?? 0).toLocaleString()}/mo`
                      )}
                    </td>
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
                      <span className={`claim-status-badge ${s.isActive !== false ? 'claim-approved' : 'claim-rejected'}`}>
                        {s.isActive !== false ? 'Active' : 'Disabled'}
                      </span>
                    </td>
                    <td className="text-right">
                      <div className="table-action-group">
                        {isEditing ? (
                          <>
                            <button
                              type="button"
                              className="btn-primary btn-sm"
                              onClick={() => void saveStaffDetails(s.id)}
                              aria-label={`Save details for ${s.fullName}`}
                            >
                              <CheckCircle2 size={13} aria-hidden="true" />
                              <span>Save</span>
                            </button>
                            <button
                              type="button"
                              className="btn-secondary btn-sm"
                              onClick={() => setEditingStaffId(null)}
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            className="btn-secondary btn-sm"
                            onClick={() => startEditing(s)}
                            aria-label={`Edit post and salary for ${s.fullName}`}
                          >
                            <Edit3 size={13} aria-hidden="true" />
                            <span>Edit</span>
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn-secondary btn-sm"
                          disabled={isSelf}
                          onClick={() => void onUpdateStaff(s.id, { isActive: s.isActive === false })}
                        >
                          {isSelf ? 'Current' : s.isActive !== false ? 'Deactivate' : 'Reactivate'}
                        </button>
                      </div>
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
