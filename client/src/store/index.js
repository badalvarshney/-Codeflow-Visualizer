import { configureStore } from '@reduxjs/toolkit';
import visualizerReducer from './visualizerSlice.js';

export const store = configureStore({
  reducer: {
    visualizer: visualizerReducer,
  },
});
