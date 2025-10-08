import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import api from '../../api';

export type UserRole = 'admin' | 'manager' | 'scrum_master' | 'employee';

export interface AppUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: UserRole;
  avatar?: string; // optional avatar URL
}

export interface UsersState {
  items: AppUser[];
  loading: boolean;
  error: string | null;
}

const initialState: UsersState = {
  items: [],
  loading: false,
  error: null,
};

export interface CreateUserInput {
  firstName: string;
  lastName: string;
  email: string;
  role: UserRole;
  avatar?: string;
}


export const fetchUsers = createAsyncThunk('users/fetchUsers', async () => {
  const response = await api.get('/users');
  return response.data;
});

export const addUser = createAsyncThunk('users/addUser', async (user: CreateUserInput) => {
  const response = await api.post('/users', user);
  return response.data;
});

export const updateUser = createAsyncThunk('users/updateUser', async (user: AppUser) => {
  const response = await api.put(`/users/${user.id}`, user);
  return response.data;
});

export const removeUser = createAsyncThunk('users/removeUser', async (userId: string) => {
  await api.delete(`/users/${userId}`);
  return userId;
});

const usersSlice = createSlice({
  name: 'users',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchUsers.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchUsers.fulfilled, (state, action: PayloadAction<AppUser[]>) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchUsers.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || 'Failed to fetch users';
      })
      .addCase(addUser.fulfilled, (state, action: PayloadAction<AppUser>) => {
        state.items.push(action.payload);
      })
      .addCase(updateUser.fulfilled, (state, action: PayloadAction<AppUser>) => {
        const index = state.items.findIndex(user => user.id === action.payload.id);
        if (index !== -1) {
          state.items[index] = action.payload;
        }
      })
      .addCase(removeUser.fulfilled, (state, action: PayloadAction<string>) => {
        state.items = state.items.filter(user => user.id !== action.payload);
      });
  },
});

export default usersSlice.reducer;
