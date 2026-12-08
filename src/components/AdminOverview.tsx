import React from 'react'
import { Users, UserCheck, TrendingUp, Gift, FileClock, CheckSquare, DollarSign } from 'lucide-react'
import type { ReportsOverview } from '../types'

interface AdminOverviewProps {
  reports: ReportsOverview | null
  onSelectMember?: (memberId: string) => void
  onNavigateClaims?: () => void
}

export const AdminOverview: React.FC<AdminOverviewProps> = ({
  reports,
  onSelectMember,
  onNavigateClaims,
}) => {
  if (!reports) {
    return (
      <div className="policy-container">
        <div className="policy-card">
          <p className="section-desc">Loading operational loyalty analytics from PostgreSQL...</p>
        </div>
      </div>
    )
  }

  const { summary, monthlyTransactions, tierDistribution, memberActivity, shiftCoverage = [] } = reports
  const maxMonthlyValue = Math.max(
    1,
    ...monthlyTransactions.map((m) => Math.max(m.milesIssued, m.milesRedeemed))
  )
  const totalTierMembers = Math.max(
    1,
    tierDistribution.reduce((acc, item) => acc + item.count, 0)
  )

  return (
    <div className="overview-container" role="region" aria-label="Loyalty Operations Dashboard and Reports">
      <div className="section-page-header">
        <div>
          <h2 className="section-page-title">Loyalty Operations & Analytics Overview</h2>
          <p className="section-page-subtitle">
            Live operational summary computed directly from PostgreSQL member, mileage, claim, and redemption records.
          </p>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="stats-cards-grid">
        <div className="stat-kpi-card">
          <div className="stat-kpi-top">
            <span className="stat-kpi-label">Total Members</span>
            <Users size={16} className="stat-kpi-icon" aria-hidden="true" />
          </div>
          <div className="stat-kpi-value">{summary.totalMembers.toLocaleString()}</div>
          <span className="stat-kpi-hint">{summary.activeMembers} active accounts</span>
        </div>

        <div className="stat-kpi-card">
          <div className="stat-kpi-top">
            <span className="stat-kpi-label">Total Staff</span>
            <UserCheck size={16} className="stat-kpi-icon" aria-hidden="true" />
          </div>
          <div className="stat-kpi-value">{summary.totalStaff.toLocaleString()}</div>
          <span className="stat-kpi-hint">{summary.activeStaff} active operators</span>
        </div>

        <div className="stat-kpi-card">
          <div className="stat-kpi-top">
            <span className="stat-kpi-label">Total Miles Issued</span>
            <TrendingUp size={16} className="stat-kpi-icon text-positive" aria-hidden="true" />
          </div>
          <div className="stat-kpi-value">{summary.totalMilesIssued.toLocaleString()}</div>
          <span className="stat-kpi-hint">Available liability: {summary.totalAvailableMiles.toLocaleString()}</span>
        </div>

        <div className="stat-kpi-card">
          <div className="stat-kpi-top">
            <span className="stat-kpi-label">Total Miles Redeemed</span>
            <Gift size={16} className="stat-kpi-icon" aria-hidden="true" />
          </div>
          <div className="stat-kpi-value">{summary.totalMilesRedeemed.toLocaleString()}</div>
          <span className="stat-kpi-hint">Across {summary.totalRedemptions} redemptions</span>
        </div>

        <div className="stat-kpi-card">
          <div className="stat-kpi-top">
            <span className="stat-kpi-label">Pending Claims</span>
            <FileClock size={16} className="stat-kpi-icon text-warning" aria-hidden="true" />
          </div>
          <div className="stat-kpi-value">{summary.pendingClaims.toLocaleString()}</div>
          <span className="stat-kpi-hint">
            {summary.totalClaims} total claims recorded
            {onNavigateClaims && summary.pendingClaims > 0 && (
              <>
                {' | '}
                <button type="button" className="inline-link-btn" onClick={onNavigateClaims}>
                  Review Queue
                </button>
              </>
            )}
          </span>
        </div>

        <div className="stat-kpi-card">
          <div className="stat-kpi-top">
            <span className="stat-kpi-label">Total Redemptions</span>
            <CheckSquare size={16} className="stat-kpi-icon" aria-hidden="true" />
          </div>
          <div className="stat-kpi-value">{summary.totalRedemptions.toLocaleString()}</div>
          <span className="stat-kpi-hint">Approved and fulfilled requests</span>
        </div>

        {summary.totalMonthlyPayroll !== undefined && (
          <div className="stat-kpi-card">
            <div className="stat-kpi-top">
              <span className="stat-kpi-label">Monthly Staff Payroll</span>
              <DollarSign size={16} className="stat-kpi-icon text-positive" aria-hidden="true" />
            </div>
            <div className="stat-kpi-value">${summary.totalMonthlyPayroll.toLocaleString()}</div>
            <span className="stat-kpi-hint">Active staff monthly salary total</span>
          </div>
        )}
      </div>

      {/* Charts Row */}
      <div className="reports-charts-grid">
        <div className="policy-card report-chart-card">
          <div className="report-card-header">
            <div>
              <h3 className="section-title">Monthly Miles Transaction Report</h3>
              <p className="section-desc">Comparison of miles issued vs miles redeemed per calendar month.</p>
            </div>
            <div className="chart-legend" aria-label="Chart Legend">
              <span className="legend-item">
                <span className="legend-swatch swatch-issued" />
                <span>Miles Issued</span>
              </span>
              <span className="legend-item">
                <span className="legend-swatch swatch-redeemed" />
                <span>Miles Redeemed</span>
              </span>
            </div>
          </div>

          {monthlyTransactions.length === 0 ? (
            <p className="empty-chart-msg">No monthly transaction data recorded yet.</p>
          ) : (
            <div className="svg-chart-wrap">
              <svg
                className="monthly-bar-chart"
                viewBox={`0 0 ${Math.max(480, monthlyTransactions.length * 88)} 240`}
                role="img"
                aria-label="Monthly miles issued versus redeemed bar chart"
              >
                {[0, 0.25, 0.5, 0.75, 1].map((tick) => {
                  const y = 190 - tick * 150
                  const tickVal = Math.round(maxMonthlyValue * tick)
                  return (
                    <g key={tick}>
                      <line
                        x1="56"
                        y1={y}
                        x2={Math.max(460, monthlyTransactions.length * 88 - 16)}
                        y2={y}
                        stroke="#e2e8f0"
                        strokeWidth="1"
                      />
                      <text x="50" y={y + 4} textAnchor="end" fontSize="10" fill="#64748b">
                        {tickVal >= 1000 ? `${Math.round(tickVal / 1000)}k` : tickVal}
                      </text>
                    </g>
                  )
                })}

                {monthlyTransactions.map((m, idx) => {
                  const groupX = 74 + idx * 84
                  const issuedH = Math.max(2, Math.round((m.milesIssued / maxMonthlyValue) * 150))
                  const redeemedH = Math.max(2, Math.round((m.milesRedeemed / maxMonthlyValue) * 150))
                  return (
                    <g key={m.monthKey}>
                      <rect
                        x={groupX}
                        y={190 - issuedH}
                        width="22"
                        height={issuedH}
                        rx="2"
                        fill="#0f172a"
                      >
                        <title>{`${m.monthLabel}: ${m.milesIssued.toLocaleString()} miles issued`}</title>
                      </rect>
                      <rect
                        x={groupX + 26}
                        y={190 - redeemedH}
                        width="22"
                        height={redeemedH}
                        rx="2"
                        fill="#64748b"
                      >
                        <title>{`${m.monthLabel}: ${m.milesRedeemed.toLocaleString()} miles redeemed`}</title>
                      </rect>
                      <text x={groupX + 24} y="210" textAnchor="middle" fontSize="11" fill="#334155">
                        {m.monthLabel}
                      </text>
                      <text x={groupX + 24} y="224" textAnchor="middle" fontSize="10" fill="#64748b">
                        {m.transactionCount} txns
                      </text>
                    </g>
                  )
                })}
              </svg>
            </div>
          )}
        </div>

        <div className="policy-card">
          <h3 className="section-title">Membership Tier Distribution</h3>
          <p className="section-desc">Active member segmentation across loyalty tier levels.</p>
          <div className="tier-breakdown-list">
            {tierDistribution.map((item) => {
              const pct = Math.round((item.count / totalTierMembers) * 100)
              return (
                <div key={item.tier} className="tier-breakdown-row">
                  <div className="tier-breakdown-labels">
                    <span className="font-semibold">{item.tier}</span>
                    <span className="text-muted">
                      {item.count} members ({pct}%)
                    </span>
                  </div>
                  <div className="progress-track">
                    <div className="progress-fill" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              )
            })}
          </div>

          {shiftCoverage.length > 0 && (
            <div className="shift-coverage-block">
              <h4 className="section-title" style={{ marginTop: 20 }}>
                Staff Shift Coverage
              </h4>
              <div className="tier-breakdown-list">
                {shiftCoverage.map((sc) => (
                  <div key={sc.shift} className="tier-breakdown-labels">
                    <span className="font-semibold">{sc.shift}</span>
                    <span className="text-muted">{sc.count} active staff</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Member Activity Report */}
      <div className="policy-card">
        <h3 className="section-title">Member Activity Report</h3>
        <p className="section-desc">
          Top frequent flyer accounts ordered by lifetime accrued mileage, flights, and redemption activity.
        </p>

        <div className="table-responsive">
          <table className="corporate-table" aria-label="Member Activity Report">
            <thead>
              <tr>
                <th scope="col">FF Number</th>
                <th scope="col">Member Name</th>
                <th scope="col">Tier</th>
                <th scope="col" className="text-right">Available Miles</th>
                <th scope="col" className="text-right">Flights</th>
                <th scope="col" className="text-right">Redemptions</th>
                <th scope="col">Last Activity</th>
              </tr>
            </thead>
            <tbody>
              {memberActivity.map((row) => (
                <tr key={row.memberId}>
                  <td className="font-mono">{row.ffNumber}</td>
                  <td>
                    {onSelectMember ? (
                      <button
                        type="button"
                        className="inline-link-btn font-semibold"
                        onClick={() => onSelectMember(row.memberId)}
                      >
                        {row.memberName}
                      </button>
                    ) : (
                      <span className="font-semibold">{row.memberName}</span>
                    )}
                  </td>
                  <td>
                    <span className={`tier-badge tier-${row.tier.toLowerCase().replace(' ', '-')}`}>
                      {row.tier}
                    </span>
                  </td>
                  <td className="text-right font-mono">{row.availableMiles.toLocaleString()}</td>
                  <td className="text-right">{row.flightCount}</td>
                  <td className="text-right">{row.redemptionCount}</td>
                  <td>{row.lastActivity ? String(row.lastActivity).slice(0, 10) : 'None'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
