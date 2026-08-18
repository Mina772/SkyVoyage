import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { api, setAccessToken, errorMessage } from '../../services/api.js';

export const login = createAsyncThunk('auth/login', async (credentials, { rejectWithValue }) => {
  try {
    const { data } = await api.post('/auth/login', credentials);
    setAccessToken(data.data.accessToken);
    return data.data.user;
  } catch (err) {
    return rejectWithValue(errorMessage(err));
  }
});

export const register = createAsyncThunk('auth/register', async (payload, { rejectWithValue }) => {
  try {
    const { data } = await api.post('/auth/register', payload);
    setAccessToken(data.data.accessToken);
    return data.data.user;
  } catch (err) {
    return rejectWithValue(errorMessage(err));
  }
});

export const restoreSession = createAsyncThunk('auth/restore', async (_, { rejectWithValue }) => {
  try {
    const { data } = await api.post('/auth/refresh');
    setAccessToken(data.data.accessToken);
    return data.data.user;
  } catch {
    return rejectWithValue(null);
  }
});

export const logout = createAsyncThunk('auth/logout', async () => {
  try {
    await api.post('/auth/logout');
  } finally {
    setAccessToken(null);
  }
});

const authSlice = createSlice({
  name: 'auth',
  initialState: {
    user: null,
    status: 'idle', // idle | loading | authenticated | unauthenticated
    error: null,
  },
  reducers: {
    sessionExpired(state) {
      state.user = null;
      state.status = 'unauthenticated';
    },
    userUpdated(state, action) {
      state.user = action.payload;
    },
    clearAuthError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(login.pending, (s) => {
        s.error = null;
        s.status = 'loading';
      })
      .addCase(login.fulfilled, (s, a) => {
        s.user = a.payload;
        s.status = 'authenticated';
      })
      .addCase(login.rejected, (s, a) => {
        s.error = a.payload;
        s.status = 'unauthenticated';
      })
      .addCase(register.pending, (s) => {
        s.error = null;
        s.status = 'loading';
      })
      .addCase(register.fulfilled, (s, a) => {
        s.user = a.payload;
        s.status = 'authenticated';
      })
      .addCase(register.rejected, (s, a) => {
        s.error = a.payload;
        s.status = 'unauthenticated';
      })
      .addCase(restoreSession.pending, (s) => {
        s.status = 'loading';
      })
      .addCase(restoreSession.fulfilled, (s, a) => {
        s.user = a.payload;
        s.status = 'authenticated';
      })
      .addCase(restoreSession.rejected, (s) => {
        s.status = 'unauthenticated';
      })
      .addCase(logout.fulfilled, (s) => {
        s.user = null;
        s.status = 'unauthenticated';
      });
  },
});

export const { sessionExpired, userUpdated, clearAuthError } = authSlice.actions;
export default authSlice.reducer;
