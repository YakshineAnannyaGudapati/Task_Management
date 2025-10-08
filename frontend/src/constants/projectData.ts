export interface Project {
  id: string;
  name: string;
  description: string;
  status: 'active' | 'completed' | 'on-hold';
  progress: number;
  totalTasks: number;
  completedTasks: number;
  team: {
    id: string;
    name: string;
    avatar: string;
  }[];
  createdAt: string;
  dueDate: string;
}

export interface Sprint {
  id: string;
  name: string;
  projectId: string;
  status: 'planning' | 'active' | 'completed';
  startDate: string;
  endDate: string;
  totalTasks: number;
  completedTasks: number;
  description: string;
}

