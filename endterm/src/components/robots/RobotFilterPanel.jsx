import { RotateCcw, Search, SlidersHorizontal, Star, X } from 'lucide-react';
import {
  AUTONOMY_OPTIONS,
  CHASSIS_OPTIONS,
  POWER_OPTIONS,
  SECTOR_OPTIONS,
  SORT_OPTIONS,
  STATUS_OPTIONS,
} from '../../models/schemas.js';

export function RobotFilterPanel({
  query,
  searchInput,
  onSearchInputChange,
  onFilterChange,
  onResetAll,
  activeFilterCount,
  isFetching,
}) {
  return (
    <section className="filter-panel" aria-label="Search and filter robotic units">
      <div className="search-row">
        <div className="search-box-wrap">
          <Search size={16} className="search-icon" />
          <input
            type="search"
            className="input"
            placeholder="Search by callsign, serial (AST-014), manufacturer, chassis, or sector..."
            value={searchInput}
            onChange={(e) => onSearchInputChange(e.target.value)}
            aria-label="Search robotic units"
          />
          {searchInput && (
            <button
              type="button"
              className="clear-search-btn"
              onClick={() => {
                onSearchInputChange('');
                onFilterChange({ q: '' });
              }}
              aria-label="Clear search"
            >
              <X size={15} />
            </button>
          )}
        </div>

        <label className="field-group" style={{ minWidth: '215px', flexDirection: 'row', alignItems: 'center', gap: '0.5rem' }}>
          <span className="field-label" style={{ whiteSpace: 'nowrap' }}>Sort by:</span>
          <select
            className="select"
            value={query.sort}
            onChange={(e) => onFilterChange({ sort: e.target.value }, { resetPage: true })}
            aria-label="Sort robotic units"
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>

        <button
          type="button"
          className={`btn btn-sm ${query.favoritesOnly ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => onFilterChange({ favoritesOnly: !query.favoritesOnly })}
        >
          <Star size={14} fill={query.favoritesOnly ? 'currentColor' : 'none'} />
          Watchlist Only
        </button>

        {activeFilterCount > 0 && (
          <button type="button" className="btn btn-secondary btn-sm" onClick={onResetAll}>
            <RotateCcw size={14} />
            Reset ({activeFilterCount})
          </button>
        )}
      </div>

      {/* 6 Functional Server/API-Level Filters */}
      <div className="filters-grid">
        <label className="field-group">
          <span className="field-label">1. Chassis Class</span>
          <select
            className="select"
            value={query.chassis}
            onChange={(e) => onFilterChange({ chassis: e.target.value })}
          >
            <option value="All">All Chassis</option>
            {CHASSIS_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>{opt}</option>
            ))}
          </select>
        </label>

        <label className="field-group">
          <span className="field-label">2. Operational Status</span>
          <select
            className="select"
            value={query.status}
            onChange={(e) => onFilterChange({ status: e.target.value })}
          >
            <option value="All">All Statuses</option>
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>{opt}</option>
            ))}
          </select>
        </label>

        <label className="field-group">
          <span className="field-label">3. Deployment Sector</span>
          <select
            className="select"
            value={query.sector}
            onChange={(e) => onFilterChange({ sector: e.target.value })}
          >
            <option value="All">All Sectors</option>
            {SECTOR_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>{opt}</option>
            ))}
          </select>
        </label>

        <label className="field-group">
          <span className="field-label">4. Autonomy Tier</span>
          <select
            className="select"
            value={query.tier}
            onChange={(e) => onFilterChange({ tier: e.target.value })}
          >
            <option value="All">All Autonomy Tiers</option>
            {AUTONOMY_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>{opt}</option>
            ))}
          </select>
        </label>

        <label className="field-group">
          <span className="field-label">5. Power Core</span>
          <select
            className="select"
            value={query.power}
            onChange={(e) => onFilterChange({ power: e.target.value })}
          >
            <option value="All">All Power Cores</option>
            {POWER_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>{opt}</option>
            ))}
          </select>
        </label>

        <label className="field-group">
          <span className="field-label">6. Min Battery ({query.minBattery}%)</span>
          <select
            className="select"
            value={query.minBattery}
            onChange={(e) => onFilterChange({ minBattery: Number(e.target.value) })}
          >
            <option value={0}>Any Battery (0%+)</option>
            <option value={30}>30%+ Reserve</option>
            <option value={50}>50%+ Reserve</option>
            <option value={75}>75%+ Mission Ready</option>
            <option value={90}>90%+ Peak Charge</option>
          </select>
        </label>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.78rem', color: 'var(--text-muted)', flexWrap: 'wrap', gap: '0.5rem' }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
          <SlidersHorizontal size={13} />
          Query synchronized with URL parameters (`useSearchParams` + `350ms` debounce)
        </span>
        {isFetching && <span style={{ color: '#34d399' }}>Refreshing telemetry slice...</span>}
      </div>
    </section>
  );
}
