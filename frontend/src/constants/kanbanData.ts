// Hardcoded Kanban board data for demo
import avatar1 from '../assets/avatar1.jpeg';
import avatar3 from '../assets/avatar3.jpeg';
import avatar4 from '../assets/avatar4.jpeg';
import avatar5 from '../assets/avatar5.jpg';
export const teamMembers = [
  { id: 'u1', name: 'Alice', avatar: avatar1 },
  { id: 'u2', name: 'Bob', avatar: avatar3 },
  { id: 'u3', name: 'Charlie', avatar: avatar4 },
  { id: 'u4', name: 'Dana', avatar: avatar5 },
];

export const kanbanColumns = [
  { id: 'todo', title: 'TO DO' },
  { id: 'inprogress', title: 'IN PROGRESS' },
  { id: 'inreview', title: 'IN REVIEW' },
  { id: 'qa', title: 'QA' },
  { id: 'done', title: 'DONE' },
];

export const kanbanTasks = [
  // TO DO
  {
    id: 'T-101',
    title: 'Setup project structure',
    status: 'todo',
    assignee: teamMembers[0],
    attention: true,
  },
  {
    id: 'T-106',
    title: 'Design dashboard layout',
    status: 'todo',
    assignee: teamMembers[1],
  },
  {
    id: 'T-107',
    title: 'Create API documentation',
    status: 'todo',
    assignee: teamMembers[2],
  },

  // IN PROGRESS
  {
    id: 'T-102',
    title: 'Implement login screen',
    status: 'inprogress',
    assignee: teamMembers[1],
  },
  {
    id: 'T-108',
    title: 'Build registration form',
    status: 'inprogress',
    assignee: teamMembers[3],
  },
  {
    id: 'T-109',
    title: 'Set up CI/CD pipeline',
    status: 'inprogress',
    assignee: teamMembers[0],
    attention: true,
  },

  // IN REVIEW
  {
    id: 'T-103',
    title: 'Add Redux store',
    status: 'inreview',
    assignee: teamMembers[2],
  },
  {
    id: 'T-110',
    title: 'Integrate theme switcher',
    status: 'inreview',
    assignee: teamMembers[1],
  },
  {
    id: 'T-111',
    title: 'Update user profile page',
    status: 'inreview',
    assignee: teamMembers[3],
  },

  // QA
  {
    id: 'T-104',
    title: 'Write unit tests',
    status: 'qa',
    assignee: teamMembers[3],
  },
  {
    id: 'T-112',
    title: 'Cross-browser testing',
    status: 'qa',
    assignee: teamMembers[2],
  },
  {
    id: 'T-113',
    title: 'Performance benchmarking',
    status: 'qa',
    assignee: teamMembers[0],
  },

  // DONE
  {
    id: 'T-105',
    title: 'Deploy to production',
    status: 'done',
    assignee: teamMembers[0],
  },
  {
    id: 'T-114',
    title: 'Fix navigation bug',
    status: 'done',
    assignee: teamMembers[1],
  },
  {
    id: 'T-115',
    title: 'Refactor utils library',
    status: 'done',
    assignee: teamMembers[2],
  },
];

export const sprintTitle = 'Sprint 12: UI Improvements';
