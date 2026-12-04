import React from 'react'
import { Search, Loader2, X } from 'lucide-react'

interface MemberSearchProps {
  value: string
  onChange: (val: string) => void
  tierFilter: string
  onTierFilterChange: (val: string) => void
  statusFilter: string
  onStatusFilterChange: (val: string) => void
  airportFilter: string
  onAirportFilterChange: (val: string) => void
  availableAirports: string[]
  isLoading: boolean
  totalCount: number
  filteredCount: number
}

export const MemberSearch: React.FC<MemberSearchProps> = ({
  value,
  onChange,
  tierFilter,
  onTierFilterChange,
  statusFilter,
  onStatusFilterChange,
  airportFilter,
  onAirportFilterChange,
  availableAirports,
  isLoading,
  totalCount,
  filteredCount,
}) => {
  return (
    <div className="search-bar-wrapper">
      <div className="search-input-container">
        <label htmlFor="member-search-input" className="sr-only">
          Search member by name, FF number, or passport
        </label>
        <Search className="search-field-icon" size={18} aria-hidden="true" />
        <input
          id="member-search-input"
          type="text"
          className="search-input"
          placeholder="Search member by name, FF number, or passport"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-label="Search member by name, FF number, or passport"
          autoComplete="off"
          spellCheck="false"
        />

        {isLoading && (
          <div
            className="search-spinner"
            data-testid="loading-spinner"
            role="status"
            aria-label="Searching frequent flyer database"
          >
            <Loader2 className="animate-spin" size={18} />
          </div>
        )}

        {value && !isLoading && (
          <button
            type="button"
            className="search-clear-btn"
            onClick={() => onChange('')}
            aria-label="Clear search input"
          >
            <X size={16} aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="search-filters-row" aria-label="Member Filters">
        <div className="filter-select-group">
          <label htmlFor="filter-tier" className="sr-only">Filter by Tier</label>
          <select
            id="filter-tier"
            className="filter-select"
            value={tierFilter}
            onChange={(e) => onTierFilterChange(e.target.value)}
            aria-label="Filter by Tier"
          >
            <option value="All">All Tiers</option>
            <option value="Silver">Silver</option>
            <option value="Gold">Gold</option>
            <option value="Platinum">Platinum</option>
            <option value="Executive Diamond">Executive Diamond</option>
          </select>
        </div>

        <div className="filter-select-group">
          <label htmlFor="filter-status" className="sr-only">Filter by Account Status</label>
          <select
            id="filter-status"
            className="filter-select"
            value={statusFilter}
            onChange={(e) => onStatusFilterChange(e.target.value)}
            aria-label="Filter by Account Status"
          >
            <option value="All">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Flagged">Flagged</option>
            <option value="Suspended">Suspended</option>
          </select>
        </div>

        <div className="filter-select-group">
          <label htmlFor="filter-airport" className="sr-only">Filter by Home Airport</label>
          <select
            id="filter-airport"
            className="filter-select"
            value={airportFilter}
            onChange={(e) => onAirportFilterChange(e.target.value)}
            aria-label="Filter by Home Airport"
          >
            <option value="ALL">All Bases</option>
            {availableAirports.map((code) => (
              <option key={code} value={code}>
                {code}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="search-meta" aria-live="polite">
        Showing {filteredCount} of {totalCount} registered members
      </div>
    </div>
  )
}
