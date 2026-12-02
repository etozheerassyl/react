import { configureStore } from '@reduxjs/toolkit';
import missionsReducer from '../features/missions/missionsSlice.js';
import profileReducer from '../features/profile/profileSlice.js';
import robotsReducer from '../features/robots/robotsSlice.js';

export const store = configureStore({
  reducer: {
    robots: robotsReducer,
    missions: missionsReducer,
    profile: profileReducer,
  },
});
