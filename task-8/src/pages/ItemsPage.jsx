import { useState, useEffect, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import { ItemCard } from "../components/ItemCard";
import { CreateModal } from "../components/CreateModal";
import { useItemsList, useAssetMutations } from "../hooks/useAssets";
import { useWatchlist } from "../hooks/useWatchlist";
import { useDebounce } from "../hooks/useDebounce";
import { usePwa } from "../pwa/PwaContext";
import {
  CachedDataBanner,
  OfflineResourceFallback,
} from "../components/PwaBanners";
import {
  SearchIcon,
  PlusIcon,
  RefreshIcon,
  AlertCircleIcon,
  CheckCircleIcon,
  TerminalIcon,
  DatabaseIcon,
  StarIcon,
} from "../components/Icons";

export function ItemsPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  // 1. Read filter/search state directly from URLSearchParams (never duplicated in Redux)
  const searchQuery = searchParams.get("search") || "";
  const statusFilter = searchParams.get("status") || "All";
  const categoryFilter = searchParams.get("category") || "All";
  const priorityFilter = searchParams.get("priority") || "All";
  const watchlistOnly = searchParams.get("watchlist") === "true";
  const sortBy = searchParams.get("sort") || "name";
  const page = Math.max(1, Number(searchParams.get("page")) || 1);

  // Local temporary UI state for immediate text input + 350ms debounce sync to URL
  const [searchInput, setSearchInput] = useState(searchQuery);
  const debouncedSearch = useDebounce(searchInput, 350);
  const isUserTypingRef = useRef(false);

  // Sync local input if URL search changes externally (e.g. Back/Forward or Reset)
  useEffect(() => {
    if (!isUserTypingRef.current) {
      setSearchInput(searchQuery);
    }
  }, [searchQuery]);

  // Apply debounced search input to URLSearchParams automatically
  useEffect(() => {
    if (!isUserTypingRef.current) return;
    const trimmed = debouncedSearch.trim();
    if (trimmed === searchQuery) {
      isUserTypingRef.current = false;
      return;
    }

    isUserTypingRef.current = false;
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (!trimmed) next.delete("search");
        else next.set("search", trimmed);
        next.delete("page");
        return next;
      },
      { replace: true }
    );
  }, [debouncedSearch, searchQuery, setSearchParams]);

  // 2. Redux Toolkit query & mutation hooks
  const { isOnline } = usePwa();
  const { pinnedCount } = useWatchlist();
  const query = searchParams.toString();
  const {
    items,
    totalItems,
    totalPages,
    dataSource,
    cachedAt,
    isLoading,
    isFetching,
    isStale,
    dataUpdatedAt,
    isOfflineError,
    error,
    refetch,
  } = useItemsList(query);

  const { createNewAsset, isCreating } = useAssetMutations();

  // Local temporary UI state for Create Modal & toast notification
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [notification, setNotification] = useState(null);

  const isDebouncing = searchInput.trim() !== searchQuery;

  const updateParam = (key, value, resetPage = true) => {
    setSearchParams((prev) => {
      const nextParams = new URLSearchParams(prev);
      if (
        !value ||
        value === "All" ||
        value === "false" ||
        (key === "page" && Number(value) === 1)
      ) {
        nextParams.delete(key);
      } else {
        nextParams.set(key, value);
      }
      if (resetPage && key !== "page") {
        nextParams.delete("page");
      }
      return nextParams;
    });
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    isUserTypingRef.current = false;
    updateParam("search", searchInput.trim());
  };

  const handleClearSearch = () => {
    isUserTypingRef.current = false;
    setSearchInput("");
    updateParam("search", "");
  };

  const handleResetAllFilters = () => {
    isUserTypingRef.current = false;
    setSearchInput("");
    setSearchParams(new URLSearchParams());
  };

  const handleCreateAsset = async (formData) => {
    try {
      const created = await createNewAsset(formData);
      setIsCreateModalOpen(false);
      setNotification({
        type: "success",
        text: `Asset #${created.id} "${created.name}" created via Redux thunk and affected slices refreshed.`,
      });
      setTimeout(() => setNotification(null), 4000);
      return true;
    } catch (err) {
      setNotification({
        type: "error",
        text: typeof err === "string" ? err : err?.message || "Failed to create asset.",
      });
      setTimeout(() => setNotification(null), 4000);
      return false;
    }
  };

  const hasActiveFilters =
    Boolean(searchQuery) ||
    statusFilter !== "All" ||
    categoryFilter !== "All" ||
    priorityFilter !== "All" ||
    watchlistOnly ||
    sortBy !== "name";

  const cacheStatusLabel = isFetching
    ? "Dispatching Thunk..."
    : dataSource === "cache"
      ? "SW Cache: Offline Snapshot"
      : isStale
        ? "Redux Slice: Stale (30s TTL)"
        : "Redux Slice: Fresh Hit";

  return (
    <div className="items-page-container">
      {/* Header Bar */}
      <div className="items-header-bar">
        <div>
          <div className="badge-tag">REDUX TOOLKIT CENTRAL REGISTRY</div>
          <h1 className="page-title">Operational Telemetry Assets</h1>
          <p className="page-subtitle">
            URL search parameters (<code>useSearchParams</code>) with 350ms live debounce, normalized{" "}
            <code>assetsSlice</code> entity caching, and automatic refresh after CRUD mutations.
          </p>
        </div>

        <div className="items-header-actions">
          <span className={`cache-status-pill ${isFetching ? "syncing" : isStale ? "stale" : "fresh"}`}>
            <DatabaseIcon className="meta-pill-icon" />
            <span>{cacheStatusLabel}</span>
            {dataUpdatedAt ? (
              <span className="cache-time-tag">
                ({new Date(dataUpdatedAt).toLocaleTimeString()})
              </span>
            ) : null}
          </span>

          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => refetch()}
            disabled={isFetching}
            title="Dispatch forced fetchAssetsList thunk"
          >
            <RefreshIcon className={isFetching ? "spin" : ""} />
            <span>{isFetching ? "Syncing..." : "Refresh"}</span>
          </button>

          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setIsCreateModalOpen(true)}
          >
            <PlusIcon />
            <span>Deploy New Asset</span>
          </button>
        </div>
      </div>

      {/* Notification Toast */}
      {notification && (
        <div className={`notification-banner banner-${notification.type}`}>
          {notification.type === "success" ? <CheckCircleIcon /> : <AlertCircleIcon />}
          <span>{notification.text}</span>
          <button type="button" className="close-banner" onClick={() => setNotification(null)}>✕</button>
        </div>
      )}

      {/* Filter and Search Control Panel */}
      <div className="filter-controls-card">
        {/* Search Row */}
        <form className="search-row-form" onSubmit={handleSearchSubmit}>
          <div className="search-field-wrap">
            <SearchIcon className="search-icon" />
            <input
              type="text"
              className="search-input"
              placeholder="Search by asset name, sector, specifications, or lead (debounced)..."
              value={searchInput}
              onChange={(e) => {
                isUserTypingRef.current = true;
                setSearchInput(e.target.value);
              }}
            />
            {isDebouncing && (
              <span className="debounce-indicator-pill">Debouncing...</span>
            )}
            {searchInput && (
              <button
                type="button"
                className="search-clear-btn"
                onClick={handleClearSearch}
                title="Clear search input"
              >
                ✕
              </button>
            )}
          </div>
          <button type="submit" className="btn btn-primary search-submit-btn">
            <span>Filter</span>
          </button>
          <button
            type="button"
            className={`btn watchlist-filter-btn ${watchlistOnly ? "active" : ""}`}
            onClick={() => updateParam("watchlist", watchlistOnly ? "" : "true")}
            title="Filter registry by your personalized Operator Watchlist"
          >
            <StarIcon filled={watchlistOnly || pinnedCount > 0} />
            <span>Watchlist ({pinnedCount})</span>
          </button>
        </form>

        {/* Filter Dropdowns Grid */}
        <div className="filter-dropdowns-grid">
          <div className="control-group">
            <label htmlFor="filter-status" className="control-label">Status</label>
            <select
              id="filter-status"
              className="control-select"
              value={statusFilter}
              onChange={(e) => updateParam("status", e.target.value)}
            >
              <option value="All">All Statuses</option>
              <option value="Active">Active</option>
              <option value="In Maintenance">In Maintenance</option>
              <option value="Deploying">Deploying</option>
              <option value="Standby">Standby</option>
              <option value="Decommissioned">Decommissioned</option>
            </select>
          </div>

          <div className="control-group">
            <label htmlFor="filter-category" className="control-label">Category</label>
            <select
              id="filter-category"
              className="control-select"
              value={categoryFilter}
              onChange={(e) => updateParam("category", e.target.value)}
            >
              <option value="All">All Categories</option>
              <option value="Defense & Security">Defense &amp; Security</option>
              <option value="Power & Energy">Power &amp; Energy</option>
              <option value="Data Communications">Data Communications</option>
              <option value="Cyber Defense">Cyber Defense</option>
              <option value="AI & Robotics">AI &amp; Robotics</option>
              <option value="Infrastructure">Infrastructure</option>
            </select>
          </div>

          <div className="control-group">
            <label htmlFor="filter-priority" className="control-label">Priority</label>
            <select
              id="filter-priority"
              className="control-select"
              value={priorityFilter}
              onChange={(e) => updateParam("priority", e.target.value)}
            >
              <option value="All">All Priorities</option>
              <option value="Critical">Critical</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
          </div>

          <div className="control-group">
            <label htmlFor="filter-sort" className="control-label">Sort Order</label>
            <select
              id="filter-sort"
              className="control-select"
              value={sortBy}
              onChange={(e) => updateParam("sort", e.target.value)}
            >
              <option value="name">Name (A-Z)</option>
              <option value="name-desc">Name (Z-A)</option>
              <option value="health-desc">Health (Highest First)</option>
              <option value="health-asc">Health (Lowest First)</option>
              <option value="budget-desc">Budget (Highest First)</option>
              <option value="budget-asc">Budget (Lowest First)</option>
              <option value="priority">Threat Priority</option>
              <option value="id-desc">ID (Newest First)</option>
              <option value="id-asc">ID (Oldest First)</option>
            </select>
          </div>
        </div>

        {/* Active Filters Summary & Reset */}
        <div className="active-filters-bar">
          <div className="filters-meta">
            <span className="results-count">
              Showing <strong>{items.length}</strong> of <strong>{totalItems}</strong> matching assets
            </span>
            {hasActiveFilters && (
              <span className="url-sync-indicator">
                🔗 URL Parameters Active
              </span>
            )}
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              className="btn-clear-all"
              onClick={handleResetAllFilters}
            >
              Reset All Filters
            </button>
          )}
        </div>
      </div>

      {/* Cached Data Indicator */}
      {!isLoading && !error && items.length > 0 && (
        <CachedDataBanner
          dataSource={dataSource}
          cachedAt={cachedAt}
          dataUpdatedAt={dataUpdatedAt}
          onRetry={refetch}
          isFetching={isFetching}
        />
      )}

      {/* Main Listing Section */}
      <section className="items-list-section">
        {/* Loading State */}
        {isLoading && (
          <div className="items-grid-skeleton">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="card-skeleton">
                <div className="skeleton-row-top">
                  <div className="skeleton-pill"></div>
                  <div className="skeleton-pill"></div>
                </div>
                <div className="skeleton-title"></div>
                <div className="skeleton-line"></div>
                <div className="skeleton-line-short"></div>
                <div className="skeleton-bar"></div>
                <div className="skeleton-footer"></div>
              </div>
            ))}
          </div>
        )}

        {/* Error / Offline State */}
        {!isLoading && error && (isOfflineError || !isOnline) && (
          <OfflineResourceFallback
            resourceName="the assets registry"
            onRetry={refetch}
            isFetching={isFetching}
          />
        )}

        {!isLoading && error && !isOfflineError && isOnline && (
          <div className="items-state-alert alert-error">
            <AlertCircleIcon className="alert-large-icon" />
            <div className="alert-content">
              <h3>Error Querying Telemetry Registry</h3>
              <p>{error}</p>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => refetch()}
              >
                <RefreshIcon />
                <span>Retry Request</span>
              </button>
            </div>
          </div>
        )}

        {/* Empty State */}
        {!isLoading && !error && items.length === 0 && (
          <div className="items-state-alert alert-empty">
            <TerminalIcon className="alert-large-icon" />
            <div className="alert-content">
              <h3>No Matching Assets Found</h3>
              <p>
                No telemetry assets match the current filter criteria:
                {watchlistOnly && " Watchlist Only,"}
                {searchQuery && ` search: "${searchQuery}",`}
                {statusFilter !== "All" && ` status: "${statusFilter}",`}
                {categoryFilter !== "All" && ` category: "${categoryFilter}",`}
                {priorityFilter !== "All" && ` priority: "${priorityFilter}".`}
              </p>
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleResetAllFilters}
              >
                Clear All Search Parameters
              </button>
            </div>
          </div>
        )}

        {/* Cards Grid */}
        {!isLoading && !error && items.length > 0 && (
          <div className="items-cards-grid">
            {items.map((item) => (
              <ItemCard key={item.id} item={item} />
            ))}
          </div>
        )}

        {/* Pagination Bar */}
        {!isLoading && !error && totalPages > 1 && (
          <div className="pagination-wrapper">
            <button
              type="button"
              className="btn btn-secondary pagination-btn"
              disabled={page <= 1}
              onClick={() => updateParam("page", String(page - 1), false)}
            >
              Previous
            </button>

            <div className="pagination-pages">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <button
                  key={p}
                  type="button"
                  className={`page-num-btn ${p === page ? "active" : ""}`}
                  onClick={() => updateParam("page", String(p), false)}
                >
                  {p}
                </button>
              ))}
            </div>

            <button
              type="button"
              className="btn btn-secondary pagination-btn"
              disabled={page >= totalPages}
              onClick={() => updateParam("page", String(page + 1), false)}
            >
              Next
            </button>
          </div>
        )}
      </section>

      {/* Create Modal */}
      <CreateModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onCreate={handleCreateAsset}
        isSubmitting={isCreating}
      />
    </div>
  );
}
export default ItemsPage;
