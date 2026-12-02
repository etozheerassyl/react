import { Database, RefreshCw } from 'lucide-react';
import {
  EmptyState,
  ErrorBanner,
  SkeletonGrid,
} from '../components/common/FeedbackStates.jsx';
import { PaginationBar } from '../components/common/PaginationBar.jsx';
import { RobotCard } from '../components/robots/RobotCard.jsx';
import { RobotFilterPanel } from '../components/robots/RobotFilterPanel.jsx';
import { usePwa } from '../context/PwaContext.jsx';
import { useFleetCatalog } from '../hooks/useFleetCatalog.js';
import { usePersonalProfile } from '../hooks/usePersonalProfile.js';
import OfflinePage from './OfflinePage.jsx';

export default function ItemsListPage() {
  const { isOnline } = usePwa();
  const {
    query,
    searchInput,
    setSearchInput,
    applyQueryPatch,
    resetAllFilters,
    forceRefresh,
    activeFilterCount,
    items,
    total,
    page,
    limit,
    totalPages,
    source,
    isLoading,
    isFetching,
    error,
  } = useFleetCatalog();

  const { isRobotFavorite, toggleFavoriteRobot } = usePersonalProfile();

  return (
    <div>
      <header className="page-header">
        <div>
          <span className="eyebrow">Primary Entity · 120 Autonomous Robotic Units</span>
          <h1 className="page-title">Autonomous Fleet Registry</h1>
          <p className="page-subtitle">
            Server-equivalent API search, 6 multi-dimensional filters, 8 sort modes, and configurable pagination synced with URL query parameters.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
          <span className="badge badge-cyan" title="Data source indicator">
            <Database size={12} />
            Source: {source === 'sw-cache' ? 'Offline SW Cache' : 'Live API / Redux Cache'}
          </span>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={forceRefresh}
            disabled={isFetching}
          >
            <RefreshCw size={14} />
            Revalidate API
          </button>
        </div>
      </header>

      <RobotFilterPanel
        query={query}
        searchInput={searchInput}
        onSearchInputChange={setSearchInput}
        onFilterChange={applyQueryPatch}
        onResetAll={resetAllFilters}
        activeFilterCount={activeFilterCount}
        isFetching={isFetching}
      />

      {error && !isLoading && items.length === 0 ? (
        !isOnline ? (
          <OfflinePage />
        ) : (
          <ErrorBanner
            title="Unable to Load Robotic Fleet Catalog"
            message={error}
            onRetry={forceRefresh}
          />
        )
      ) : isLoading ? (
        <SkeletonGrid count={limit > 12 ? 12 : limit} />
      ) : items.length === 0 ? (
        <EmptyState
          title="No Robotic Units Match Current Filters"
          description="Try broadening your battery threshold, clearing search terms, or resetting sector/chassis filters."
          actionLabel="Reset All Search & Filter Settings"
          onAction={resetAllFilters}
        />
      ) : (
        <>
          <div className="robots-grid">
            {items.map((robot) => (
              <RobotCard
                key={robot.id}
                robot={robot}
                isFavorite={isRobotFavorite(robot.id)}
                onToggleFavorite={toggleFavoriteRobot}
              />
            ))}
          </div>

          <PaginationBar
            page={page}
            totalPages={totalPages}
            total={total}
            limit={limit}
            onPageChange={(nextPage) => applyQueryPatch({ page: nextPage }, { resetPage: false })}
            onLimitChange={(nextLimit) => applyQueryPatch({ limit: nextLimit }, { resetPage: true })}
          />
        </>
      )}
    </div>
  );
}
