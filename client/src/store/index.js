import { configureStore } from '@reduxjs/toolkit';
import { apiSlice } from '~services/apiSlice';
import { pincodeApi } from '~services/pincodeApi';
import { persistStore, FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER } from 'redux-persist';
import rootReducer from './rootReducer';

export const store = configureStore({
  reducer: rootReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: [FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER],
      },
      immutableStateInvariant: false,
    }).concat(apiSlice.middleware, pincodeApi.middleware),
  devTools: true,
});

export const persistor = persistStore(store);
