import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useSearchParams } from 'react-router-dom';
import { selectFavoriteRobotIds } from '../features/profile/profileSlice.js';
import {
  fetchRobotsListThunk,
  getCanonicalRobotQueryKey,
  makeSelectRobotsByQueryKey,
} from '../features/robots/robotsSlice.js';
import { DEFAULT_ROBOT_QUERY } from '../models/schemas.js';
import { normalizeRobotQuery } from '../services/robotsService.js';
import { useDebounce } from './useDebounce.js';

/**
 * Custom Hook #3 — URL-Synchronized Fleet Catalog Search, Filtering, Sorting & Pagination.
 *
 * Synchronizes `useSearchParams` with debounced search input and Redux Toolkit
 * normalized query caching while avoiding duplicate requests for unchanged queries.
 */
export function useFleetCatalog() {
  const dispatch = useDispatch();
  const [searchParams, setSearchParams] = useSearchParams();
  const favoriteIds = useSelector(selectFavoriteRobotIds);

  // Parse active query directly from URL search parameters
  const activeQuery = useMemo(() => {
    return normalizeRobotQuery({
      q: searchParams.get('q') ?? DEFAULT_ROBOT_QUERY.q,
      chassis: searchParams.get('chassis') ?? DEFAULT_ROBOT_QUERY.chassis,
      status: searchParams.get('status') ?? DEFAULT_ROBOT_QUERY.status,
      sector: searchParams.get('sector') ?? DEFAULT_ROBOT_QUERY.sector,
      tier: searchParams.get('tier') ?? DEFAULT_ROBOT_QUERY.tier,
      power: searchParams.get('power') ?? DEFAULT_ROBOT_QUERY.power,
      minBattery: searchParams.get('minBattery') ?? DEFAULT_ROBOT_QUERY.minBattery,
      favoritesOnly: searchParams.get('fav') === 'true',
      sort: searchParams.get('sort') ?? DEFAULT_ROBOT_QUERY.sort,
      page: searchParams.get('page') ?? DEFAULT_ROBOT_QUERY.page,
      limit: searchParams.get('limit') ?? DEFAULT_ROBOT_QUERY.limit,
    });
  }, [searchParams]);

  // Local controlled input state for debounced search typing
  const [searchInput, setSearchInput] = useState(activeQuery.q);
  const debouncedSearch = useDebounce(searchInput, 350);

  // Keep controlled search box synced when user navigates via browser Back/Forward or resets filters
  useEffect(() => {
    setSearchInput((prev) => (prev === activeQuery.q ? prev : activeQuery.q));
  }, [activeQuery.q]);

  const applyQueryPatch = useCallback(
    (patch, { replace = false, resetPage = true } = {}) => {
      const next = normalizeRobotQuery({
        ...activeQuery,
        ...patch,
        page: resetPage ? 1 : patch.page ?? activeQuery.page,
      });

      const nextParams = new URLSearchParams();
      if (next.q) nextParams.set('q', next.q);
      if (next.chassis !== 'All') nextParams.set('chassis', next.chassis);
      if (next.status !== 'All') nextParams.set('status', next.status);
      if (next.sector !== 'All') nextParams.set('sector', next.sector);
      if (next.tier !== 'All') nextParams.set('tier', next.tier);
      if (next.power !== 'All') nextParams.set('power', next.power);
      if (next.minBattery > 0) nextParams.set('minBattery', String(next.minBattery));
      if (next.favoritesOnly) nextParams.set('fav', 'true');
      if (next.sort !== DEFAULT_ROBOT_QUERY.sort) nextParams.set('sort', next.sort);
      if (next.page > 1) nextParams.set('page', String(next.page));
      if (next.limit !== DEFAULT_ROBOT_QUERY.limit) nextParams.set('limit', String(next.limit));

      // Avoid no-op URL writes for unchanged search values
      if (nextParams.toString() === searchParams.toString()) {
        return;
      }
      setSearchParams(nextParams, { replace });
    },
    [activeQuery, searchParams, setSearchParams]
  );

  // Sync debounced search input to URL parameters only when it actually differs
  useEffect(() => {
    const trimmed = debouncedSearch.trim();
    if (trimmed !== activeQuery.q) {
      applyQueryPatch({ q: trimmed }, { replace: true, resetPage: true });
    }
  }, [debouncedSearch, activeQuery.q, applyQueryPatch]);

  const queryKey = useMemo(
    () => getCanonicalRobotQueryKey(activeQuery, favoriteIds),
    [activeQuery, favoriteIds]
  );

  const selectListSlot = useMemo(() => makeSelectRobotsByQueryKey(), []);
  const listView = useSelector((state) => selectListSlot(state, queryKey));

  const lastPromiseRef = useRef(null);

  useEffect(() => {
    const thunkPromise = dispatch(fetchRobotsListThunk({ query: activeQuery }));
    lastPromiseRef.current = thunkPromise;
    return () => {
      // Abort in-flight request if user rapidly changes filters/search/pages
      thunkPromise.abort?.();
    };
  }, [dispatch, queryKey, activeQuery]);

  const forceRefresh = useCallback(() => {
    dispatch(fetchRobotsListThunk({ query: activeQuery, force: true }));
  }, [dispatch, activeQuery]);

  const resetAllFilters = useCallback(() => {
    setSearchInput('');
    setSearchParams(new URLSearchParams());
  }, [setSearchParams]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (activeQuery.q) count += 1;
    if (activeQuery.chassis !== 'All') count += 1;
    if (activeQuery.status !== 'All') count += 1;
    if (activeQuery.sector !== 'All') count += 1;
    if (activeQuery.tier !== 'All') count += 1;
    if (activeQuery.power !== 'All') count += 1;
    if (activeQuery.minBattery > 0) count += 1;
    if (activeQuery.favoritesOnly) count += 1;
    return count;
  }, [activeQuery]);

  return {
    query: activeQuery,
    searchInput,
    setSearchInput,
    applyQueryPatch,
    resetAllFilters,
    forceRefresh,
    activeFilterCount,
    ...listView,
  };
}
