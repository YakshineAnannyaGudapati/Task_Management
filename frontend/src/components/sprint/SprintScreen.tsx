import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import type { Project, Sprint } from '../../constants/projectData';
import type { Task } from '../../types/task';
import KanbanBoard from '../layout/KanbanBoard';
import TopNavBar from '../layout/TopNavBar';
import CreateSprintDialog from '../layout/CreateSprintDialog';
import { nameToUrl, nameForSearch } from '../../utils/urlUtils';
import api from '../../api';
import { toast } from '../../lib/toast';
import { useAuth } from '../../hooks/useAuth';

const SprintScreen = () => {
  const { projectName, sprintName } = useParams<{ projectName: string; sprintName: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [project, setProject] = useState<Project | null>(null);
  const [sprint, setSprint] = useState<Sprint | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [tasks, setTasks] = useState<Task[]>([]);
  const [showCreateTask, setShowCreateTask] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskDescription, setNewTaskDescription] = useState('');
  const [newTaskAssigneeId, setNewTaskAssigneeId] = useState<string>('');
  const [newTaskTitleError, setNewTaskTitleError] = useState<string | null>(null);
  const [newTaskAssigneeError, setNewTaskAssigneeError] = useState<string | null>(null);
  const [newTaskPriority, setNewTaskPriority] = useState<'Low' | 'Medium' | 'High'>('Medium');
  const [newTaskDueDate, setNewTaskDueDate] = useState('');
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [isTaskDrawerOpen, setIsTaskDrawerOpen] = useState(false);
  console.log("isTaskDrawerOpen: ",isTaskDrawerOpen);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showMoreOptions, setShowMoreOptions] = useState(false);
  const [showCreateSprintDialog, setShowCreateSprintDialog] = useState(false);
  const [showCompleteSprintModal, setShowCompleteSprintModal] = useState(false);

  const [users, setUsers] = useState<Array<{
    id: string;
    first_name: string;
    last_name: string;
    email: string;
    profile_image?: string;
    avatar?: string; // Keeping for backward compatibility
    roles?: string[];
    role?: string;
  }>>([]);

  // Normalize user name fields coming from different APIs
  const getUserNames = (u: any) => {
    // prefer explicit fields, fall back to name tokenization, then email local-part
    const rawFirst = (u.first_name || u.firstName || (u.name && u.name.split(' ')[0]) || '').toString().trim();
    const rawLast = (u.last_name || u.lastName || (u.name && u.name.split(' ').slice(1).join(' ')) || '').toString().trim();
  const capitalize = (s: string) => s ? s.charAt(0).toUpperCase() + s.slice(1) : '';
  if (rawFirst || rawLast) return { first: capitalize(rawFirst), last: capitalize(rawLast) };

    // derive from email like 'john.doe@example.com' => first: John, last: Doe
    if (u.email) {
      const local = (u.email.split('@')[0] || '').replace(/[^a-zA-Z0-9._-]/g, ' ');
      const parts = local.split(/[._\-\s]+/).filter(Boolean);
  const firstFromEmail = parts[0] ? capitalize(parts[0]) : '';
  const lastFromEmail = parts.length > 1 ? parts.slice(1).map((p: string) => capitalize(p)).join(' ') : '';
  return { first: firstFromEmail, last: lastFromEmail };
    }

    return { first: '', last: '' };
  };

  // Helper to get display initials for a user (two letters when possible)
  const getInitials = (u: any) => {
    const { first, last } = getUserNames(u);
    if (first || last) {
      const a = first ? first[0].toUpperCase() : '';
      const b = last ? last[0].toUpperCase() : '';
      const combined = (a + b).trim();
      if (combined) return combined;
      if (first) return first[0].toUpperCase();
    }
    // fallback: take first two letters of email local part
    if (u.email) {
      const local = (u.email.split('@')[0] || '').replace(/[^a-zA-Z0-9]/g, '');
      return local.slice(0, 2).toUpperCase() || u.email[0].toUpperCase();
    }
    return '?';
  };

  // Popup state for showing full list of members when clicking avatars
  const [showUserPopup, setShowUserPopup] = useState(false);
  // currently selected user in the popup (used when clicking an avatar)
  const [popupUser, setPopupUser] = useState<any | null>(null);

  // Note: roles are displayed where needed using getUserNames/getInitials

  // Resolve avatar/profile_image values to full URLs served by backend
  const getAvatarUrl = (profileImage?: string) => {
    if (!profileImage) return '';
    
    // If it's already a full URL, return it as is
    if (/^https?:\/\//i.test(profileImage)) {
      return profileImage;
    }
    
    // Clean the path
    const cleanPath = profileImage.startsWith('/') ? profileImage.substring(1) : profileImage;
    
    // Get the base URL from the API instance or fall back to current origin
    const baseUrl = (api as any)?.defaults?.baseURL || window.location.origin;
    
    // Construct the full URL
    return `${baseUrl}/${cleanPath}`;
};

  useEffect(() => {
    function handleDocClick(e: any) {
      const t = e.target as HTMLElement;
      if (!t.closest('.more-options') && !t.closest('[data-more-options-button]')) {
        setShowMoreOptions(false);
      }
    }
    if (showMoreOptions) document.addEventListener('mousedown', handleDocClick);
    return () => document.removeEventListener('mousedown', handleDocClick);
  }, [showMoreOptions]);

  useEffect(() => {
    if (!projectName || !sprintName) return;
    let mounted = true;
    setLoading(true);
    setError(null);

    const fetchData = async () => {
      try {
        const searchProjectName = nameForSearch(projectName);
        const projectRes = await api.get(`/projects/search?name=${encodeURIComponent(searchProjectName)}`);
        const foundProject = projectRes.data.data?.[0] || null;
        if (!mounted) return;
        setProject(foundProject);

        if (foundProject) {
          const searchSprintName = nameForSearch(sprintName);
          const sprintRes = await api.get(`/sprints/search?name=${encodeURIComponent(searchSprintName)}&projectId=${foundProject.id}`);
          const foundSprint = sprintRes.data.data?.[0] || null;
          if (!mounted) return;
          setSprint(foundSprint);

            if (foundSprint) {
            const teamRes = await api.get(`/projects/${foundProject.id}/team`);
            // Debug: log raw team response to inspect user object shape
            // Remove these logs after verifying shape
            // eslint-disable-next-line no-console
            console.log('DEBUG: teamRes.data.data =', teamRes.data.data);
            // Log first nested user object for easier inspection
            // eslint-disable-next-line no-console
            if (Array.isArray(teamRes.data.data) && teamRes.data.data.length > 0) console.log('DEBUG: first nested user =', JSON.stringify(teamRes.data.data[0].user, null, 2));
            // normalize backend user object from nested team.user payload
// 🔧 Normalize and deduplicate team users
let team = (teamRes.data.data || [])
  .map((m: any) => {
    const u = m.user || {};
    const names = getUserNames(u);
    const id = u.id || m.user_id || u.email || null; // fallback if id missing
    
    // Extract roles from the user object or the team member mapping
    const roles = Array.isArray(u.roles) ? u.roles : 
                 (m.role ? [m.role] : 
                 (u.role ? [u.role] : []));
    
    return {
      id,
      first_name: names.first,
      last_name: names.last,
      email: u.email,
      profile_image: u.profile_image || '',
      avatar: u.profile_image || '', // Keeping for backward compatibility
      roles: roles,
      role: roles[0] || undefined,
    };
  })
  .filter((x: any) => x && x.id); // keep only valid users (removed email requirement)

// ✅ Deduplicate by id or email
const seen = new Map<string, any>();
team.forEach((t: any) => {
  const key = (t.email || String(t.id)).trim().toLowerCase();
  if (!seen.has(key)) seen.set(key, t);
});
team = Array.from(seen.values());

// ✅ Store clean team list
setUsers(team);

              

            // Use nested payload; avoid fetching /users/:id for each member to prevent 403s
            if (mounted) setUsers(team);

            const tasksRes = await api.get(`/tasks?sprintId=${foundSprint.id}`);
            const rawTasks = tasksRes.data.data || [];
            const transformedTasks = rawTasks.map((task: any) => {
              const assignee = team.find((u: any) => u.id === task.assignee_id) || null;
              return {
                id: task.id,
                title: task.name,
                description: task.description,
                status: task.status,
                priority: task.priority,
                assigneeId: task.assignee_id,
                // include avatar/profile image from team payload so KanbanBoard can resolve it
                assignee: assignee ? { 
                  id: assignee.id, 
                  name: `${assignee.first_name || ''} ${assignee.last_name || ''}`, 
                  profile_image: assignee.profile_image || assignee.avatar || '',
                  avatar: assignee.profile_image || assignee.avatar || '' // Keeping for backward compatibility
                } : null,
                dueDate: task.due_date,
                completedAt: task.completed_at,
                createdAt: task.created_at,
                updatedAt: task.updated_at,
                sprintId: task.sprint_id,
                projectId: task.project_id
              };
            });
            if (mounted) setTasks(transformedTasks);

            // Fallback: if team is empty, try to populate users from task assignees by using any nested task.assignee info
            if ((!team || team.length === 0) && rawTasks.length > 0) {
              const assigneeIds = Array.from(new Set(rawTasks.map((t: any) => t.assignee_id).filter(Boolean))) as string[];
              // try to build minimal user entries from task data without calling /users/:id
              const guessed: any[] = assigneeIds.map((id) => ({ 
                id, 
                first_name: '', 
                firstName: '', 
                last_name: '', 
                lastName: '', 
                email: '', 
                profile_image: '',
                avatar: '', // Keeping for backward compatibility
                roles: undefined 
              }));
              if (guessed.length && mounted) setUsers(guessed);
            }
          }
        }
      } catch (err: any) {
        if (mounted) setError(err?.response?.data?.message || 'Failed to fetch sprint data');
      } finally {
        if (mounted) setLoading(false);
      }
    };

    fetchData();

    return () => { mounted = false; };
  }, [projectName, sprintName]);

  useEffect(() => {
    if (users.length > 0) {
      console.log('Users data:', JSON.stringify(users.map(u => ({
        id: u.id,
        name: `${u.first_name} ${u.last_name}`,
        profile_image: u.profile_image,
        hasProfileImage: !!u.profile_image
      })), null, 2));
    }
  }, [users]);

  useEffect(() => {
    if (users.length > 0) {
      setNewTaskAssigneeId((prev) => prev || users[0].id);
    } else {
      setNewTaskAssigneeId('');
    }
  }, [users]);

  // helper to check if a user is an employee
  const isEmployeeUser = (u: any) => {
    if (!u) return false;
    if (Array.isArray(u.roles)) return u.roles.map((r: string) => r.toLowerCase()).includes('employee');
    if (u.role) return String(u.role).toLowerCase() === 'employee';
    return false;
  };

  const handleBackToProject = () => {
    const urlFriendlyProjectName = nameToUrl(project!.name);
    navigate(`/dashboard/${urlFriendlyProjectName}`);
  };

  const handleBackToDashboard = () => navigate('/dashboard');

  const handleCompleteSprint = async () => {
    if (!sprint) return;
  // prompt via modal
  // this function will be called after modal confirmation
    setLoading(true);
    try {
      await api.put(`/sprints/${sprint.id}`, { status: 'completed' });
      const sRes = await api.get(`/sprints/${sprint.id}`);
      setSprint(sRes.data);
      // move tasks locally to done
      setTasks((prev) => prev.map(t => ({ ...t, status: 'done', completedAt: new Date().toISOString() })));
  toast('Sprint marked completed.', { type: 'success' });
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to complete sprint');
  toast('Failed to complete sprint.', { type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleCreateSprint = async (data: { name: string; startDate: string; endDate: string; description?: string }) => {
    if (!project?.id) return;
    setLoading(true);
    try {
      const res = await api.post('/sprints', {
        project_id: project.id,
        name: data.name,
        start_date: data.startDate || null,
        end_date: data.endDate || null,
        description: data.description || null,
      });
      // refresh sprint info
      const sRes = await api.get(`/sprints/${res.data.id}`);
      setSprint(sRes.data);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to create sprint');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    // reset per-field errors
    setNewTaskTitleError(null);
    setNewTaskAssigneeError(null);

    if (!sprint) return;
    let hasError = false;
    if (!newTaskTitle.trim()) {
      setNewTaskTitleError('Mandatory field');
      hasError = true;
    }
    // assignee is optional in many apps; if business requires assignee, validate here
    // if assignee required uncomment next lines
    // if (!newTaskAssigneeId) { setNewTaskAssigneeError('Mandatory field'); hasError = true; }
    if (hasError) return; // do not show toasts for validation
    setLoading(true);
    try {
      const createRes = await api.post('/tasks', {
        sprint_id: sprint.id,
        project_id: project?.id,
        name: newTaskTitle.trim(),
        description: newTaskDescription.trim(),
        status: 'todo',
        priority: newTaskPriority.toLowerCase(),
        assignee_id: newTaskAssigneeId,
        due_date: newTaskDueDate,
      });

      // Prefer using response from POST to add task immediately
      const created = createRes?.data?.data || createRes?.data || null;
      if (created && created.id) {
        const assignee = users.find(u => u.id === created.assignee_id) || null;
        const mappedTask = {
          id: created.id,
          title: created.name || created.title || newTaskTitle.trim(),
          description: created.description || newTaskDescription.trim(),
          status: created.status || 'todo',
          priority: created.priority || newTaskPriority.toLowerCase(),
          assigneeId: created.assignee_id || newTaskAssigneeId,
          assignee: assignee ? { id: assignee.id, name: `${assignee.first_name || ''} ${assignee.last_name || ''}`, avatar: assignee.avatar || '' } : null,
          dueDate: created.due_date || newTaskDueDate,
          completedAt: created.completed_at || null,
          createdAt: created.created_at || new Date().toISOString(),
          updatedAt: created.updated_at || new Date().toISOString(),
          sprintId: created.sprint_id || sprint.id,
          projectId: created.project_id || project?.id
        };
        setTasks((prev) => [mappedTask, ...prev]);
      } else {
        // fallback to refetch if response not shaped as expected
        const tRes = await api.get(`/tasks?sprintId=${sprint.id}`);
        const raw = tRes.data.data || [];
        const mapped = raw.map((task: any) => {
          const assignee = users.find(u => u.id === task.assignee_id) || null;
          return {
            id: task.id,
            title: task.name,
            description: task.description,
            status: task.status,
            priority: task.priority,
            assigneeId: task.assignee_id,
            assignee: assignee ? { id: assignee.id, name: `${assignee.first_name || ''} ${assignee.last_name || ''}`, avatar: '' } : null,
            dueDate: task.due_date,
            completedAt: task.completed_at,
            createdAt: task.created_at,
            updatedAt: task.updated_at,
            sprintId: task.sprint_id,
            projectId: task.project_id
          };
        });
        setTasks(mapped);
      }
  setNewTaskTitle('');
  setNewTaskDescription('');
  setNewTaskAssigneeId(users.filter(isEmployeeUser)[0]?.id ?? users[0]?.id ?? '');
  setNewTaskTitleError(null);
  setNewTaskAssigneeError(null);
      setNewTaskPriority('Medium');
      setNewTaskDueDate('');
      setShowCreateTask(false);
  toast('Task created.', { type: 'success' });
    } catch (err: any) {
    const msg = err?.response?.data?.message || 'Failed to create task';
    setError(msg);
    toast('Failed to create task.', { type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  // Mark a task as done both in DB and locally
  const handleMarkTaskDone = async (taskId: string) => {
    console.log('[DEBUG] handleMarkTaskDone called for', taskId, 'current tasks count', tasks.length);
    const completedAt = new Date().toISOString();
    // Optimistically update UI first so user sees immediate feedback
    setTasks((prev) => prev.map((t) => (String(t.id) === String(taskId) ? { ...t, status: 'done', completedAt } : t)));

    try {
      await api.put(`/tasks/${taskId}`, { status: 'done', completed_at: completedAt });
      console.log('[DEBUG] server update success for', taskId);
      toast('Task marked as completed.');
    } catch (err: any) {
      // If server update fails, keep optimistic update but notify user
      console.error('Failed to mark task done on server', err);
      toast('Marked done locally but failed to update server.', { type: 'error' });
      // don't re-throw: KanbanBoard expects a resolved promise so it can update ordering too
    }
  };

  if (!project || !sprint) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Sprint not found</h2>
          <p className="text-gray-600 mb-4">The sprint you're looking for doesn't exist.</p>
          <button onClick={handleBackToDashboard} className="px-4 py-2 text-blue-700 hover:underline">Back to Dashboard</button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <TopNavBar />
      {/* Breadcrumb */}
      <div className="bg-gray-100 border-b border-gray-200 w-screen">
        <div className="w-full px-4 sm:px-6 lg:px-8 py-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2 text-sm text-gray-700">
              <button onClick={handleBackToDashboard} className="hover:text-blue-600 transition-colors">Projects</button>
              <span>/</span>
              <button onClick={handleBackToProject} className="hover:text-blue-600 transition-colors">{project.name}</button>
              <span>/</span>
              <span className="text-gray-900 font-medium">{sprint.name}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Header & Tools */}
      <div className="border-b border-gray-200 w-screen">
        <div className="w-full px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div>
                <h1 className="text-2xl font-semibold text-gray-900 flex items-center gap-2">
                  {sprint.name}
                  {sprint.status === 'completed' && (
                    <span className="text-green-600 font-medium text-sm">✔ COMPLETED</span>
                  )}
                </h1>
                {sprint.description && <p className="text-sm text-gray-600">{sprint.description}</p>}
              </div>
            </div>
          </div>

         <div className="mt-3 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <input
                type="text"
                placeholder="Search tasks..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-64 px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <div className="flex -space-x-2">
                {users && users.length > 0 ? (
                  (() => {
                    const maxVisible = 3;
                    const visible = users.slice(0, maxVisible);
                    const remaining = users.length - visible.length;
                    return (
                      <>
                        {visible.map((u) => (
                          <div key={u.id} onClick={(e) => { e.stopPropagation(); setPopupUser(u); setShowUserPopup(true); }} className="cursor-pointer w-7 h-7 rounded-full border-2 border-white overflow-hidden bg-white flex items-center justify-center text-xs text-gray-700" title={`${getUserNames(u).first} ${getUserNames(u).last}`}>
                            {u.profile_image || u.avatar ? (
                              <img src={getAvatarUrl(u.profile_image || u.avatar)} alt={`${u.first_name} ${u.last_name}`} className="w-full h-full object-cover" />
                            ) : (
                              <span className="text-[10px] font-medium bg-blue-500 text-white rounded-full w-6 h-6 flex items-center justify-center">{getInitials(u)}</span>
                            )}
                          </div>
                        ))}
                        {remaining > 0 && (
                          <div className="w-7 h-7 rounded-full bg-gray-200 border-2 border-white flex items-center justify-center text-[10px] text-gray-600">+{remaining}</div>
                        )}
                      </>
                    );
                  })()
                ) : (
                  <div className="w-7 h-7 rounded-full bg-gray-200 border-2 border-white flex items-center justify-center text-[10px] text-gray-600">—</div>
                )}
              </div>
            </div>

            {/* Members popup modal (shows full list) */}
            {showUserPopup && (
              <div className="fixed inset-0 z-50 flex items-center justify-center">
                <div className="absolute inset-0 bg-black/30" onClick={() => { setShowUserPopup(false); setPopupUser(null); }} />
                <div className="relative bg-white rounded shadow-lg p-4 w-full max-w-md z-60 border border-gray-200">
                    <div className="flex items-center justify-between mb-3">
                    <div className="font-semibold">Team Members</div>
                    <button onClick={() => { setShowUserPopup(false); setPopupUser(null); }} className="p-1 rounded hover:bg-gray-100">Close</button>
                  </div>
                  <div className="grid grid-cols-1 gap-3 max-h-[60vh] overflow-y-auto">
                    {popupUser && (
                      <div className="p-2 mb-2 border rounded bg-gray-50">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 rounded-full overflow-hidden bg-gray-200 flex items-center justify-center text-lg text-gray-700">
                            {popupUser.profile_image || popupUser.avatar ? (
                              <img 
                                src={getAvatarUrl(popupUser.profile_image || popupUser.avatar)} 
                                alt={`${popupUser.first_name} ${popupUser.last_name}`} 
                                className="w-full h-full object-cover" 
                                onError={(e) => {
                                  const target = e.target as HTMLImageElement;
                                  target.style.display = 'none';
                                  const fallback = target.nextElementSibling as HTMLElement;
                                  if (fallback) fallback.classList.remove('hidden');
                                }}
                              />
                            ) : null}
                            <span className={popupUser.profile_image || popupUser.avatar ? 'hidden' : ''}>
                              {getInitials(popupUser)}
                            </span>
                          </div>
                          <div>
                <div className="font-medium">{popupUser.first_name} {popupUser.last_name} {popupUser.id === user?.id && <span className="text-xs text-gray-500">(You)</span>}</div>
                  <div className="text-xs text-gray-600">{popupUser.email}</div>
                          </div>
            {/* Members popup modal (shows full list) */}
            {showUserPopup && (
              <div className="fixed inset-0 z-50 flex items-center justify-center">
                <div className="absolute inset-0 bg-black/30" onClick={() => { setShowUserPopup(false); setPopupUser(null); }} />
                <div className="relative bg-white rounded shadow-lg p-4 w-full max-w-md z-60 border border-gray-200">
                    <div className="flex items-center justify-between mb-3">
                    <div className="font-semibold">Team Members</div>
                    <button onClick={() => { setShowUserPopup(false); setPopupUser(null); }} className="p-1 rounded hover:bg-gray-100">Close</button>
                  </div>
                  <div className="grid grid-cols-1 gap-3 max-h-[60vh] overflow-y-auto">
                    {popupUser && (
                      <div className="p-2 mb-2 border rounded bg-gray-50">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 rounded-full overflow-hidden bg-gray-200 flex items-center justify-center text-lg text-gray-700">
                            {popupUser.profile_image || popupUser.avatar ? (
                              <img 
                                src={getAvatarUrl(popupUser.profile_image || popupUser.avatar)} 
                                alt={`${popupUser.first_name} ${popupUser.last_name}`} 
                                className="w-full h-full object-cover" 
                                onError={(e) => {
                                  const target = e.target as HTMLImageElement;
                                  target.style.display = 'none';
                                  const fallback = target.nextElementSibling as HTMLElement;
                                  if (fallback) fallback.classList.remove('hidden');
                                }}
                              />
                            ) : null}
                            <span className={popupUser.profile_image || popupUser.avatar ? 'hidden' : ''}>
                              {getInitials(popupUser)}
                            </span>
                          </div>
                          <div>
                <div className="font-medium">{popupUser.first_name} {popupUser.last_name} {popupUser.id === user?.id && <span className="text-xs text-gray-500">(You)</span>}</div>
                  <div className="text-xs text-gray-600">{popupUser.email}</div>
                          </div>
                        </div>
                      </div>
                    )}
                    {users.filter(u => { const roles = Array.isArray(u.roles) ? u.roles.map((r: string) => r.toLowerCase()) : []; return !roles.includes('admin') && u.id !== popupUser?.id; }).map((u) => (
                      <div key={u.id} className="p-2 mb-2 border rounded bg-white">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full overflow-hidden bg-gray-200 flex items-center justify-center text-lg text-gray-700">
                            {u.profile_image || u.avatar ? (
                              <img 
                                src={getAvatarUrl(u.profile_image || u.avatar)} 
                                alt={`${u.first_name} ${u.last_name}`} 
                                className="w-full h-full object-cover"
                                onError={(e) => {
                                  const target = e.target as HTMLImageElement;
                                  target.style.display = 'none';
                                  const fallback = target.nextElementSibling as HTMLElement;
                                  if (fallback) fallback.classList.remove('hidden');
                                }}
                              />
                            ) : null}
                            <span className={u.profile_image || u.avatar ? 'hidden' : ''}>
                              {getInitials(u)}
                            </span>
                          </div>
                          <div>
                            <div className="font-medium">{u.first_name} {u.last_name} {u.id === user?.id && <span className="text-xs text-gray-500">(You)</span>}</div>
                            <div className="text-xs text-gray-600">{u.email}</div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
                        </div>
                      </div>
                    )}
                    {users.filter(u => { const roles = Array.isArray(u.roles) ? u.roles.map((r: string) => r.toLowerCase()) : []; return !roles.includes('admin') && u.id !== popupUser?.id; }).map((u) => (
                      <div key={u.id} className="p-2 mb-2 border rounded bg-white">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full overflow-hidden bg-gray-200 flex items-center justify-center text-lg text-gray-700">
                            {u.profile_image || u.avatar ? (
                              <img 
                                src={getAvatarUrl(u.profile_image || u.avatar)} 
                                alt={`${u.first_name} ${u.last_name}`} 
                                className="w-full h-full object-cover"
                                onError={(e) => {
                                  const target = e.target as HTMLImageElement;
                                  target.style.display = 'none';
                                  const fallback = target.nextElementSibling as HTMLElement;
                                  if (fallback) fallback.classList.remove('hidden');
                                }}
                              />
                            ) : null}
                            <span className={u.profile_image || u.avatar ? 'hidden' : ''}>
                              {getInitials(u)}
                            </span>
                          </div>
                          <div>
                            <div className="font-medium">{u.first_name} {u.last_name} {u.id === user?.id && <span className="text-xs text-gray-500">(You)</span>}</div>
                            <div className="text-xs text-gray-600">{u.email}</div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {tasks.length > 0 && user && !user.roles.includes('employee') && !(sprint.status === 'completed' || String(sprint.status).toLowerCase() === 'done') && (
              <div className="flex items-center gap-2">
                <div className="relative more-options">
                  <button data-more-options-button className="px-3 md:px-4 py-1 font-medium shadow bg-[#0052CC] text-white hover:bg-blue-700 text-sm rounded-md" onClick={(e) => { e.stopPropagation(); setShowMoreOptions(v => !v); }}>
                    More Options
                  </button>
                  {showMoreOptions && (
                    <div className="absolute right-0 mt-2 w-40 bg-white rounded-md shadow-lg border border-gray-200 z-50">
                      <button className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100" onClick={() => { setShowCreateTask(true); setShowMoreOptions(false); }}>Create Task</button>
                      <button className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100" onClick={() => { setShowCompleteSprintModal(true); setShowMoreOptions(false); }}>Complete Sprint</button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Complete Sprint Confirmation Modal */}
            {showCompleteSprintModal && (
              <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                <div className="bg-white rounded-lg shadow-xl w-full max-w-sm p-4">
                  <div className="font-semibold mb-2">Complete Sprint</div>
                  <div className="mb-4">Are you sure you want to mark this sprint as completed? All open tasks will be marked as done.</div>
                  <div className="flex justify-end gap-2">
                    <button 
                      className="px-3 py-1 bg-gray-100 rounded"
                      onClick={(e) => {
                        e.stopPropagation();
                        setShowCompleteSprintModal(false);
                      }}
                    >
                      Cancel
                    </button>
                    <button 
                      className="px-3 py-1 bg-green-600 text-white rounded"
                      onClick={async (e) => {
                        e.stopPropagation();
                        setShowCompleteSprintModal(false);
                        await handleCompleteSprint();
                      }}
                    >
                      Complete
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Kanban Board */}
      <div className="flex-1">
        {loading ? (
          <div className="h-full min-h-[50vh] flex items-center justify-center">Loading...</div>
        ) : error ? (
          <div className="h-full min-h-[50vh] flex items-center justify-center text-red-600">{error}</div>
        ) : tasks.length === 0 ? (
          <div className="h-full min-h-[50vh] flex items-center justify-center text-gray-600">
            <div className="text-center">
              <div>No tasks yet.</div>
              {user && !user.roles.includes('employee') && !(String(sprint.status).toLowerCase() === 'completed' || String(project?.status || '').toLowerCase() === 'completed') && (
                <button onClick={() => setShowCreateTask(true)} className="mt-1 text-blue-700 hover:underline">Create your first task to get started</button>
              )}
            </div>
          </div>
        ) : (
          <KanbanBoard
            showHeader={false}
            searchQuery={searchQuery}
            tasks={tasks}
            users={users}
            onTaskClick={(task: Task) => {
              setSelectedTask(task);
            }}
            onOpenDrawer={() => setIsTaskDrawerOpen(true)}
            onTasksChange={(updated: Task[]) => {
              setTasks(updated);
              if (selectedTask) {
                const refreshed = updated.find((t: Task) => t.id === selectedTask.id);
                setSelectedTask(refreshed || null);
              }
            }}
            disableTaskMenus={!!sprint && (String(sprint.status).toLowerCase() === 'completed' || String(sprint.status).toLowerCase() === 'done')}
            readOnly={!!sprint && (sprint.status?.toLowerCase() === 'completed' || sprint.status?.toLowerCase() === 'done')}
          />
        )}
      </div>
 {/* Create Task Dialog */}
      {showCreateTask && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md">
            <div className="p-4 border-b text-lg font-semibold">Create Task</div>
            <form onSubmit={handleCreateTask} className="p-4 space-y-3">
              {error && <div className="text-red-600 text-sm">{error}</div>}
              <div>
                <label className="block text-sm text-gray-700 mb-1">Title</label>
                <input type="text" value={newTaskTitle} onChange={(e) => setNewTaskTitle(e.target.value)} className="w-full border rounded px-3 py-2" />
                {newTaskTitleError && <div className="text-xs text-red-600 mt-1">{newTaskTitleError}</div>}
              </div>
              <div>
                <label className="block text-sm text-gray-700 mb-1">Description</label>
                <textarea value={newTaskDescription} onChange={(e) => setNewTaskDescription(e.target.value)} className="w-full border rounded px-3 py-2" rows={3} />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm text-gray-700 mb-1">Assignee</label>
                  <select
                    value={newTaskAssigneeId}
                    onChange={(e) => setNewTaskAssigneeId(e.target.value)}
                    className="w-full border rounded px-3 py-2 bg-white text-black focus:ring-2 focus:ring-blue-500 appearance-none"
                    disabled={users.length === 0}
                    style={{ color: 'black' }}
                  >
                    <option value="" style={{ color: 'black', backgroundColor: 'white' }}>Select Assignee</option>
                    {users.filter(isEmployeeUser).map(u => (
                      <option key={u.id} value={u.id} style={{ color: 'black', backgroundColor: 'white' }}>
                        {u.first_name} {u.last_name}
                      </option>
                    ))}
                  </select>
                  {newTaskAssigneeError && <div className="text-xs text-red-600 mt-1">{newTaskAssigneeError}</div>}
                  {users.length === 0 && (
                    <div className="text-xs text-gray-500 mt-1">No users available. Ask an admin to add users.</div>
                  )}
                </div>
                <div>
                  <label className="block text-sm text-gray-700 mb-1">Status</label>
                  <input value="To Do" readOnly className="w-full border rounded px-3 py-2 bg-gray-100 text-gray-600" />
                </div>
              </div>

      
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm text-gray-700 mb-1">Priority</label>
                  <select value={newTaskPriority} onChange={(e) => setNewTaskPriority(e.target.value as any)} className="w-full border rounded px-3 py-2">
                    <option>Low</option>
                    <option>Medium</option>
                    <option>High</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm text-gray-700 mb-1">Due Date</label>
                  <input type="date" value={newTaskDueDate} onChange={(e) => setNewTaskDueDate(e.target.value)} className="w-full border rounded px-3 py-2" />
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowCreateTask(false)} className="px-4 py-2 rounded bg-gray-100">Cancel</button>
                <button type="submit" className="px-4 py-2 rounded bg-blue-600 text-white">Create</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Sprint Dialog (from More Options) */}
      {showCreateSprintDialog && (
        <CreateSprintDialog
          isOpen={showCreateSprintDialog}
          projectId={project?.id || ''}
          onClose={() => setShowCreateSprintDialog(false)}
          onCreate={(sprintData: any) => {
            handleCreateSprint(sprintData);
            setShowCreateSprintDialog(false);
          }}
        />
      )}

      {/* Task Drawer */}
      {isTaskDrawerOpen && (
        <div className="fixed inset-0 z-40">
          <div className="absolute inset-0 bg-black/30" onClick={() => setIsTaskDrawerOpen(false)} />
          <div className="absolute right-0 top-0 h-full w-full sm:w-[420px] bg-white shadow-xl p-4 overflow-y-auto">
            <div className="flex items-center justify-between border-b pb-3 mb-4">
              <h3 className="text-lg font-semibold">{selectedTask?.title}</h3>
              <button onClick={() => setIsTaskDrawerOpen(false)} className="text-gray-500 hover:text-gray-700">Close</button>
            </div>
            <div className="space-y-3 text-sm">
              <div><span className="font-medium">ID:</span> {selectedTask?.id}</div>
              <div><span className="font-medium">Status:</span> {(selectedTask?.status || '').toString().toUpperCase()}</div>
              <div><span className="font-medium">Priority:</span> {selectedTask?.priority ?? '—'}</div>
              <div><span className="font-medium">Due Date:</span> {selectedTask?.dueDate ? new Date(selectedTask?.dueDate).toLocaleDateString() : '—'}</div>
              <div>
                <span className="font-medium">Assignee:</span>{' '}
                {selectedTask?.assigneeId ? (
                  (users.find(u => u.id === selectedTask?.assigneeId) ? `${users.find(u => u.id === selectedTask?.assigneeId)!.first_name} ${users.find(u => u.id === selectedTask?.assigneeId)!.last_name}` : 'Unknown')
                ) : '—'}
              </div>
              <div>
                <div className="font-medium mb-1">Description</div>
                <div className="text-gray-700 whitespace-pre-line">{selectedTask?.description || '—'}</div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SprintScreen;
