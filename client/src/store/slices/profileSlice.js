import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  user: [], // Array of { profile, tokens }
};

const profileSlice = createSlice({
  name: 'profile',
  initialState,
  reducers: {
    setProfile: (state, action) => {
      state.user = [action.payload];
    },
    clearProfile: (state) => {
      state.user = [];
    },
    setImpersonation: (state, action) => {
      state.user.unshift(action.payload);
    },
    clearImpersonation: (state) => {
      state.user.shift();
    },
    updateActiveTokens: (state, action) => {
      if (state.user[0]) {
        state.user[0].tokens = action.payload;
      }
    },
  },
});

export const { setProfile, clearProfile, setImpersonation, clearImpersonation, updateActiveTokens } = profileSlice.actions;
export default profileSlice.reducer;
