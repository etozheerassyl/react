import { createSelector } from "@reduxjs/toolkit";
import { selectCatalogAssets, selectCatalogMeta } from "../assets/assetsSelectors.js";
import { selectPinnedIds } from "../watchlist/watchlistSelectors.js";

export const selectDashboardState = (state) => state.dashboard;
export const selectDashboardCategory = (state) =>
  state.dashboard.selectedCategory;
export const selectDashboardHealthTierFilter = (state) =>
  state.dashboard.healthTierFilter;
export const selectAcknowledgedAlertIds = (state) =>
  state.dashboard.acknowledgedAlertIds;

/**
 * Memoized Selector #4: Computes all 5 operational KPIs, 3 visual distributions,
 * and enriched critical assets from normalized catalog entities + selected category
 * without firing redundant network calls when switching department scopes.
 */
export const computeFleetStats = (
  allItems,
  filterCategory = "All",
  healthTierFilter = "All",
  acknowledgedAlertIds = [],
  pinnedIds = []
) => {
  const categoryScoped =
    filterCategory && filterCategory !== "All"
      ? allItems.filter((i) => i.category === filterCategory)
      : allItems;

  const filteredItems =
    healthTierFilter === "Optimal"
      ? categoryScoped.filter((i) => i.systemHealth >= 90)
      : healthTierFilter === "Nominal"
        ? categoryScoped.filter((i) => i.systemHealth >= 70 && i.systemHealth < 90)
        : healthTierFilter === "Degraded"
          ? categoryScoped.filter((i) => i.systemHealth < 70)
          : categoryScoped;

  const totalCount = filteredItems.length;
  const activeCount = filteredItems.filter((i) => i.status === "Active").length;
  const maintenanceCount = filteredItems.filter((i) => i.status === "In Maintenance").length;
  const deployingCount = filteredItems.filter((i) => i.status === "Deploying").length;
  const standbyCount = filteredItems.filter((i) => i.status === "Standby").length;
  const decommissionedCount = filteredItems.filter((i) => i.status === "Decommissioned").length;

  const totalBudget = filteredItems.reduce(
    (acc, curr) => acc + (Number(curr.budget) || 0),
    0
  );
  const avgHealth =
    totalCount > 0
      ? Math.round(
          filteredItems.reduce(
            (acc, curr) => acc + (Number(curr.systemHealth) || 0),
            0
          ) / totalCount
        )
      : 0;

  const criticalCount = filteredItems.filter((i) => i.priority === "Critical").length;
  const highCount = filteredItems.filter((i) => i.priority === "High").length;
  const mediumCount = filteredItems.filter((i) => i.priority === "Medium").length;
  const lowCount = filteredItems.filter((i) => i.priority === "Low").length;

  const categoryMap = {};
  allItems.forEach((item) => {
    const cat = item.category || "Unassigned";
    if (!categoryMap[cat]) {
      categoryMap[cat] = { count: 0, budget: 0, activeCount: 0 };
    }
    categoryMap[cat].count += 1;
    categoryMap[cat].budget += Number(item.budget) || 0;
    if (item.status === "Active") categoryMap[cat].activeCount += 1;
  });

  const categoryBreakdown = Object.entries(categoryMap).map(([cat, stats]) => ({
    category: cat,
    count: stats.count,
    budget: stats.budget,
    activeCount: stats.activeCount,
    percentage: allItems.length > 0 ? Math.round((stats.count / allItems.length) * 100) : 0,
  }));

  const statusBreakdown = [
    {
      status: "Active",
      count: activeCount,
      color: "#10b981",
      percent: totalCount ? Math.round((activeCount / totalCount) * 100) : 0,
    },
    {
      status: "In Maintenance",
      count: maintenanceCount,
      color: "#f59e0b",
      percent: totalCount ? Math.round((maintenanceCount / totalCount) * 100) : 0,
    },
    {
      status: "Deploying",
      count: deployingCount,
      color: "#06b6d4",
      percent: totalCount ? Math.round((deployingCount / totalCount) * 100) : 0,
    },
    {
      status: "Standby",
      count: standbyCount,
      color: "#8b5cf6",
      percent: totalCount ? Math.round((standbyCount / totalCount) * 100) : 0,
    },
    {
      status: "Decommissioned",
      count: decommissionedCount,
      color: "#ef4444",
      percent: totalCount ? Math.round((decommissionedCount / totalCount) * 100) : 0,
    },
  ];

  const healthTiers = [
    {
      tier: "Optimal (90-100%)",
      key: "Optimal",
      count: categoryScoped.filter((i) => i.systemHealth >= 90).length,
      color: "#10b981",
    },
    {
      tier: "Nominal (70-89%)",
      key: "Nominal",
      count: categoryScoped.filter((i) => i.systemHealth >= 70 && i.systemHealth < 90).length,
      color: "#38bdf8",
    },
    {
      tier: "Degraded (<70%)",
      key: "Degraded",
      count: categoryScoped.filter((i) => i.systemHealth < 70).length,
      color: "#ef4444",
    },
  ];

  const ackSet = new Set(acknowledgedAlertIds);
  const pinnedSet = new Set(pinnedIds);

  const topCriticalAssets = filteredItems
    .filter((i) => i.priority === "Critical" || i.priority === "High")
    .slice(0, 6)
    .map((asset) => ({
      ...asset,
      isAcknowledged: ackSet.has(asset.id),
      isPinned: pinnedSet.has(asset.id),
    }));

  const unacknowledgedCriticalCount = topCriticalAssets.filter(
    (a) => !a.isAcknowledged
  ).length;

  return {
    totalCount,
    activeCount,
    activeRate: totalCount > 0 ? Math.round((activeCount / totalCount) * 100) : 0,
    totalBudget,
    avgHealth,
    criticalCount,
    highCount,
    mediumCount,
    lowCount,
    categoryBreakdown,
    statusBreakdown,
    healthTiers,
    topCriticalAssets,
    unacknowledgedCriticalCount,
    allCategories: Array.from(new Set(allItems.map((i) => i.category))),
  };
};

export const selectDashboardMetrics = createSelector(
  [
    selectCatalogAssets,
    selectCatalogMeta,
    selectDashboardCategory,
    selectDashboardHealthTierFilter,
    selectAcknowledgedAlertIds,
    selectPinnedIds,
  ],
  (
    catalogAssets,
    catalogMeta,
    selectedCategory,
    healthTierFilter,
    acknowledgedAlertIds,
    pinnedIds
  ) => {
    if (!catalogMeta.fetchedAt && catalogAssets.length === 0) {
      return null;
    }
    return computeFleetStats(
      catalogAssets,
      selectedCategory,
      healthTierFilter,
      acknowledgedAlertIds,
      pinnedIds
    );
  }
);

export const selectGlobalFleetMetrics = createSelector(
  [selectCatalogAssets, selectCatalogMeta],
  (catalogAssets, catalogMeta) => {
    if (!catalogMeta.fetchedAt && catalogAssets.length === 0) {
      return null;
    }
    return computeFleetStats(catalogAssets, "All", "All", [], []);
  }
);
