import React from 'react'
import { Search, Loader2, X } from 'lucide-react'

interface MemberSearchProps {
  value: string
  onChange: (val: string) => void
  isLoading: boolean
  totalCount: number
  filteredCount: number
}

export const MemberSearch: React.FC<MemberSearchProps> = ({
  value,
  onChange,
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

      <div className="search-meta" aria-live="polite">
        Showing {filteredCount} of {totalCount} registered members
      </div>
    </div>
  )
}
