import { createSlice, nanoid } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import { type Sprint } from '../../constants/projectData';

export interface SprintsState {
  items: Sprint[];
}

const initialState: SprintsState = {
  items: [],
};

export interface CreateSprintInput {
  projectId: string;
  name: string;
  startDate: string;
  endDate: string;
  description?: string;
}

const sprintsSlice = createSlice({
  name: 'sprints',
  initialState,
  reducers: {
    addSprint: (state, action: PayloadAction<CreateSprintInput>) => {
      const { projectId, name, startDate, endDate, description } = action.payload;
      const newSprint: Sprint = {
        id: nanoid(),
        name,
        projectId,
        status: 'planning',
        startDate,
        endDate,
        totalTasks: 0,
        completedTasks: 0,
        description: description || '',
      };
      state.items.push(newSprint);
    },
    completeSprint: (state, action: PayloadAction<{ sprintId: string }>) => {
      const { sprintId } = action.payload;
      const sprint = state.items.find(s => s.id === sprintId);
      if (sprint) {
        sprint.status = 'completed';
      }
    },
  },
});

export const { addSprint, completeSprint } = sprintsSlice.actions;
export default sprintsSlice.reducer;
