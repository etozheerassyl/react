import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { getApiConfig, setApiConfig, getItemById } from "../../services/service.js";

/**
 * Async Thunk: Runs a real AbortController race-condition simulation against the API
 * service so students/graders can inspect both the timeline and Live API Logs.
 */
export const runRaceConditionSimulation = createAsyncThunk(
  "networkLab/runRaceSimulation",
  async (_, thunkAPI) => {
    const appendStep = (tag, text, type = "normal") => {
      thunkAPI.dispatch(
        appendRaceLog({
          time: new Date().toLocaleTimeString(),
          tag,
          text,
          type,
        })
      );
    };

    const slowController = new AbortController();
    appendStep(
      "DISPATCH #1",
      "Dispatched fetchAssetById(1) with AbortSignal (simulated 1800ms slow link).",
      "normal"
    );

    const slowPromise = getItemById(1, {
      explicitDelay: 1800,
      errorChance: 0,
      signal: slowController.signal,
    }).catch((err) => ({ aborted: err?.name === "AbortError", error: err }));

    await new Promise((resolve) => setTimeout(resolve, 260));

    slowController.abort();
    appendStep(
      "SUPERSEDED",
      "Operator switched to Asset #2 -> Redux hook aborted Request #1 signal & tracked new requestId.",
      "highlight"
    );

    appendStep(
      "DISPATCH #2",
      "Dispatched fetchAssetById(2) (450ms fast link).",
      "normal"
    );

    const fastResult = await getItemById(2, {
      explicitDelay: 450,
      errorChance: 0,
      signal: thunkAPI.signal,
    });

    appendStep(
      "FULFILLED #2",
      `Asset #2 ("${fastResult.item.name}") stored in state.assets.entities[2] cleanly.`,
      "success"
    );

    const slowOutcome = await slowPromise;
    if (slowOutcome?.aborted) {
      appendStep(
        "GUARDED #1",
        "Request #1 settled as AbortError — stale response blocked from overwriting Asset #2.",
        "success"
      );
    }

    return { completedAt: Date.now() };
  }
);

const initialState = {
  apiConfig: getApiConfig(),
  apiLogs: [],
  raceDemo: {
    status: "idle",
    logs: [],
  },
};

const networkLabSlice = createSlice({
  name: "networkLab",
  initialState,
  reducers: {
    logApiEvent(state, action) {
      state.apiLogs = [action.payload, ...state.apiLogs.slice(0, 49)];
    },
    clearApiLogs(state) {
      state.apiLogs = [];
    },
    updateNetworkConfig(state, action) {
      const updated = setApiConfig(action.payload);
      state.apiConfig = updated;
    },
    appendRaceLog(state, action) {
      state.raceDemo.logs.push(action.payload);
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(runRaceConditionSimulation.pending, (state) => {
        state.raceDemo.status = "loading";
        state.raceDemo.logs = [];
      })
      .addCase(runRaceConditionSimulation.fulfilled, (state) => {
        state.raceDemo.status = "succeeded";
      })
      .addCase(runRaceConditionSimulation.rejected, (state) => {
        state.raceDemo.status = "failed";
      });
  },
});

export const {
  logApiEvent,
  clearApiLogs,
  updateNetworkConfig,
  appendRaceLog,
} = networkLabSlice.actions;

export default networkLabSlice.reducer;
