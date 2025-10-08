import { configureStore } from '@reduxjs/toolkit';
import type { TypedUseSelectorHook } from 'react-redux';
import { useDispatch, useSelector } from 'react-redux';
import authReducer from '../modules/auth/authSlice';
import projectsReducer from '../modules/projects/projectsSlice';
import sprintsReducer from '../modules/sprints/sprintsSlice';
import usersReducer from '../modules/users/usersSlice';
import tasksReducer from '../modules/tasks/tasksSlice';

// Define the state interfaces
interface ProjectsState {
  items: any[];
}

interface SprintsState {
  items: any[];
}

interface UsersState {
  items: any[];
}

interface TasksState {
  items: any[];
  loading: boolean;
  error: string | null;
}

interface AuthState {
  user: any | null;
  isAuthenticated: boolean;
  loading: boolean;
  error: string | null;
}

// Define the root state type
type RootState = {
  auth: AuthState;
  projects: ProjectsState;
  sprints: SprintsState;
  users: UsersState;
  tasks: TasksState;
};


// No localStorage persistence. Always start with fresh state.
const preloadedState = undefined;

export const store = configureStore({
  reducer: {
    auth: authReducer,
    projects: projectsReducer,
    sprints: sprintsReducer,
    users: usersReducer,
    tasks: tasksReducer,
  },
  preloadedState,
});



export type AppDispatch = typeof store.dispatch;

export const useAppDispatch: () => AppDispatch = useDispatch;
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector;
