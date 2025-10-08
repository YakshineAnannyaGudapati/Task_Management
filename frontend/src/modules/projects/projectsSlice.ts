import { createSlice, nanoid } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import { type Project } from '../../constants/projectData';

export interface ProjectsState {
  items: Project[];
}

const initialState: ProjectsState = {
  items: [],
};

export interface CreateProjectInput {
  name: string;
  description: string;
  dueDate: string;
}

const projectsSlice = createSlice({
  name: 'projects',
  initialState,
  reducers: {
    addProject: (state, action: PayloadAction<CreateProjectInput>) => {
      const { name, description, dueDate } = action.payload;
      const newProj: Project = {
        id: nanoid(),
        name,
        description,
        status: 'active',
        progress: 0,
        totalTasks: 0,
        completedTasks: 0,
        team: [],
        createdAt: new Date().toISOString(),
        dueDate,
      };
      state.items.push(newProj);
    },
  },
});

export const { addProject } = projectsSlice.actions;
export default projectsSlice.reducer;
