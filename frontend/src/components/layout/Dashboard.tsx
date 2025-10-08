import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Project } from '../../constants/projectData';
import TopNavBar from './TopNavBar';
import CreateProjectDialog from './CreateProjectDialog';
import { nameToUrl } from '../../utils/urlUtils';
import api from '../../api';
import { useAuth } from '../../hooks/useAuth';

const Dashboard = () => {
  const { user } = useAuth();
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showMenuId, setShowMenuId] = useState<string | null>(null);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [deletingProjectId, setDeletingProjectId] = useState<string | null>(null);
  const [completingProjectId, setCompletingProjectId] = useState<string | null>(null);
  const [showCompleteConfirm, setShowCompleteConfirm] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();
  // close project menu when clicking outside
  useEffect(() => {
    function handleDocClick(e: any) {
      const target = e.target as HTMLElement;
      if (!target.closest('.project-menu') && !target.closest('[data-project-menu-button]')) {
        setShowMenuId(null);
      }
    }
    document.addEventListener('mousedown', handleDocClick);
    return () => document.removeEventListener('mousedown', handleDocClick);
  }, []);

  // Fetch projects
  useEffect(() => {
    setLoading(true);
    setError(null);
    api.get('/projects')
      .then(res => {
        const projectsFromApi = Array.isArray(res.data.data) ? res.data.data : [];
        const mappedProjects = projectsFromApi.map((p: any) => ({
          ...p,
          dueDate: p.due_date,
        }));
        setProjects(mappedProjects);
      })
      .catch(err => setError(err?.response?.data?.message || 'Failed to fetch projects'))
      .finally(() => setLoading(false));
  }, []);

  const handleProjectClick = (projectName: string) => {
    navigate(`/dashboard/${nameToUrl(projectName)}`);
  };

  const handleCreateProject = async (data: { name: string; description: string; dueDate: string; teamMembers?: string[] }) => {
    setLoading(true);
    setError(null);

    try {
      const response = await api.post('/projects', {
        name: data.name,
        description: data.description,
        due_date: data.dueDate,
        members: data.teamMembers && data.teamMembers.length ? data.teamMembers : undefined,
      });

      const newProject = response.data.data;

      // Ensure members array is present
      newProject.members = newProject.members || [];

      setProjects((prev) => [...prev, { ...newProject, dueDate: newProject.due_date }]);
      setShowCreateDialog(false);
      navigate(`/dashboard/${nameToUrl(newProject.name)}`);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to create project');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateProject = async (
    projectId: string,
    payload: { name?: string; description?: string; dueDate?: string; status?: string }
  ) => {
    setLoading(true);
    try {
      await api.put(`/projects/${projectId}`, {
        name: payload.name,
        description: payload.description,
        due_date: payload.dueDate,
        status: payload.status,
      });

      const res = await api.get('/projects');
      const projectsFromApi = Array.isArray(res.data.data) ? res.data.data : [];
      const mappedProjects = projectsFromApi.map((p: any) => ({ ...p, dueDate: p.due_date }));
      setProjects(mappedProjects);
      setShowEditDialog(false);
      setEditingProject(null);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to update project');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteProject = async (id: string) => {
    try {
      await api.delete(`/projects/${id}`);
      setProjects(projects.filter(p => p.id !== id));
      setShowDeleteConfirm(false);
    } catch (error) {
      console.error('Error deleting project:', error);
    }
  };

  const handleCompleteProject = async () => {
    if (!completingProjectId) return;
    try {
      await handleUpdateProject(completingProjectId, { status: 'completed' });
      setShowCompleteConfirm(false);
      setCompletingProjectId(null);
    } catch (error) {
      console.error('Error completing project:', error);
    }
  };

  const hasProjects = projects.length > 0;
  const canCreateProject = user?.roles?.includes('admin') || user?.roles?.includes('manager');
  const rolesLower = Array.isArray(user?.roles) ? user.roles.map((r: string) => r.toLowerCase()) : [];
  const isEmployee = rolesLower.includes('employee');

  return (
    <div className="min-h-screen bg-gray-50">
      <TopNavBar />

      <div className="bg-gray-100 border-b border-gray-200 w-screen">
        <div className="w-full px-4 sm:px-6 lg:px-8 py-2 flex items-center justify-between">
          <div className="text-sm text-gray-700">Projects</div>
          {hasProjects && canCreateProject && (
            <button
              onClick={() => setShowCreateDialog(true)}
              className="px-3 py-1 bg-blue-600 text-white text-sm rounded-md hover:bg-blue-700"
            >
              
              Create Project
            </button>
          )}
        </div>
      </div>

      <div className="w-full px-4 sm:px-6 lg:px-8 py-8">
        {loading ? (
          <div className="min-h-[40vh] flex items-center justify-center">Loading...</div>
        ) : error ? (
          <div className="min-h-[40vh] flex items-center justify-center text-red-600">{error}</div>
        ) : hasProjects ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {(() => {
              // sort so completed projects render last
              const sorted = [...projects].sort((a, b) => {
                const aDone = String(a.status).toLowerCase() === 'completed' || String(a.status).toLowerCase() === 'done';
                const bDone = String(b.status).toLowerCase() === 'completed' || String(b.status).toLowerCase() === 'done';
                if (aDone === bDone) return 0;
                return aDone ? 1 : -1;
              });
              return sorted.map((project) => (
              <div
                key={project.id}
                className="bg-white border border-gray-200 rounded-lg shadow-sm p-5 hover:shadow-md transition-shadow cursor-pointer w-full relative"
              >
                <div className="flex items-center justify-between">
                  <div onClick={() => handleProjectClick(project.name)} className="flex-1">
                    <h3 className="text-sm sm:text-base text-gray-800 font-medium">{project.name}</h3>
                  </div>

                  {/* Menu: only show if project not completed */}
                  {!(String(project.status).toLowerCase() === 'completed' || String(project.status).toLowerCase() === 'done') && !isEmployee && (
                    <div className="relative">
                      <button
                        data-project-menu-button
                        className="p-1 rounded-full hover:bg-gray-100"
                        onClick={(e) => { e.stopPropagation(); setShowMenuId(prev => prev === project.id ? null : project.id); }}
                      >
                        <span className="sr-only">Open menu</span>
                        <svg width="20" height="20" fill="none" viewBox="0 0 24 24">
                          <circle cx="5" cy="12" r="2" fill="currentColor"/>
                          <circle cx="12" cy="12" r="2" fill="currentColor"/>
                          <circle cx="19" cy="12" r="2" fill="currentColor"/>
                        </svg>
                      </button>

                      {showMenuId === project.id && (
                        <div className="absolute right-0 mt-2 w-40 bg-white rounded-md shadow-lg py-1 border border-gray-200 z-50 project-menu">
                          {/* Edit */}
                          <button
                            className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                            onClick={(e) => { e.stopPropagation(); setEditingProject(project); setShowEditDialog(true); setShowMenuId(null); }}
                          >Edit</button>

                          {/* Complete */}
                          {project.status !== 'completed' && (
                            <button
                              className="block w-full text-left px-4 py-2 text-sm text-green-700 hover:bg-green-100"
                              onClick={(e) => {
                                e.stopPropagation();
                                setCompletingProjectId(project.id);
                                setShowCompleteConfirm(true);
                                setShowMenuId(null);
                              }}
                            >Complete</button>
                          )}

                          {/* Delete */}
                          <button
                            className="block w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-100"
                            onClick={(e) => { e.stopPropagation(); setDeletingProjectId(project.id); setShowDeleteConfirm(true); setShowMenuId(null); }}
                          >Delete</button>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="mt-3 text-sm text-gray-600">
                  <div className="mb-1"><span className="font-medium">Description:</span> {project.description || '—'}</div>
                  <div className="mb-1"><span className="font-medium">Due:</span> {project.dueDate ? new Date(project.dueDate).toLocaleDateString() : '—'}</div>
                  <div>
                    <span className="font-medium">Status:</span>{" "}
                    {project.status === 'completed' ? (
                      <span className="text-green-700 font-medium">{String(project.status).toUpperCase()}</span>
                    ) : (
                      (project.status || 'In Progress').toString().toUpperCase()
                    )}
                  </div>
                </div>
              </div>
              ));
            })()}
          </div>
        ) : (
          <div className="min-h-[50vh] flex items-center justify-center text-center">
            {canCreateProject ? (
              <div>
                <h2 className="text-xl font-semibold text-gray-900 mb-2">No projects created so far</h2>
                <button onClick={() => setShowCreateDialog(true)} className="text-blue-700 hover:underline">
                  Create your first project
                </button>
              </div>
            ) : (
              <div className="max-w-md">
                <h2 className="text-xl font-semibold text-gray-900 mb-2">No Projects Available</h2>
                <p className="text-gray-600">No projects are available for your account at the moment.</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Create Project Dialog */}
      <CreateProjectDialog
        isOpen={showCreateDialog}
        onClose={() => setShowCreateDialog(false)}
        onCreate={handleCreateProject}
      />

      {/* Edit Project Dialog */}
      {showEditDialog && editingProject && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md">
            <div className="p-4 border-b font-semibold">Edit Project</div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const form = e.target as any;
                handleUpdateProject(editingProject.id, {
                  name: form.name.value,
                  description: form.description.value,
                  dueDate: form.dueDate.value
                });
              }}
              className="p-4 space-y-3"
            >
              <div>
                <label className="block text-sm text-gray-700 mb-1">Name</label>
                <input name="name" defaultValue={editingProject.name} className="w-full border rounded px-3 py-2" required />
              </div>
              <div>
                <label className="block text-sm text-gray-700 mb-1">Description</label>
                <textarea name="description" defaultValue={editingProject.description} className="w-full border rounded px-3 py-2" rows={3} />
              </div>
              <div>
                <label className="block text-sm text-gray-700 mb-1">Due Date</label>
                <input type="date" name="dueDate" defaultValue={editingProject.dueDate ? new Date(editingProject.dueDate).toISOString().slice(0,10) : ''} className="w-full border rounded px-3 py-2" />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => { setShowEditDialog(false); setEditingProject(null); }} className="px-3 py-1 bg-gray-100 rounded">Cancel</button>
                <button type="submit" className="px-3 py-1 bg-blue-600 text-white rounded">Save</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Complete confirm */}
      {showCompleteConfirm && completingProjectId && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-sm p-4">
            <div className="font-semibold mb-2">Complete Project</div>
            <div className="mb-4">Are you sure you want to mark this project as completed?</div>
            <div className="flex justify-end gap-2">
              <button 
                className="px-3 py-1 bg-gray-100 rounded" 
                onClick={() => setShowCompleteConfirm(false)}
              >
                Cancel
              </button>
              <button 
                className="px-3 py-1 bg-green-600 text-white rounded" 
                onClick={handleCompleteProject}
              >
                Complete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete confirm */}
      {showDeleteConfirm && deletingProjectId && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-sm p-4">
            <div className="font-semibold mb-2">Delete Project</div>
            <div className="mb-4">Are you sure you want to delete this project? This action cannot be undone.</div>
            <div className="flex justify-end gap-2">
              <button className="px-3 py-1 bg-gray-100 rounded" onClick={() => setShowDeleteConfirm(false)}>Cancel</button>
              <button className="px-3 py-1 bg-red-600 text-white rounded" onClick={() => handleDeleteProject(deletingProjectId)}>Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
