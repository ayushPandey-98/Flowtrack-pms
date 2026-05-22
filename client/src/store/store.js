import { configureStore } from "@reduxjs/toolkit";
import sharedDataReducer from "./sharedDataSlice";

export const store = configureStore({
  reducer: {
    sharedData: sharedDataReducer,
  },
});
