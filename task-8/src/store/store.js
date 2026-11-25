import { configureStore } from "@reduxjs/toolkit";
import assetsReducer from "../features/assets/assetsSlice.js";
import watchlistReducer from "../features/watchlist/watchlistSlice.js";
import dashboardReducer from "../features/dashboard/dashboardSlice.js";
import networkLabReducer, {
  logApiEvent,
} from "../features/networkLab/networkLabSlice.js";
import { subscribeToApiLogs } from "../services/service.js";

export const store = configureStore({
  reducer: {
    assets: assetsReducer,
    watchlist: watchlistReducer,
    dashboard: dashboardReducer,
    networkLab: networkLabReducer,
  },
});

// Forward API service telemetry events directly into the Redux networkLab slice
subscribeToApiLogs((event) => {
  store.dispatch(logApiEvent(event));
});

export default store;
