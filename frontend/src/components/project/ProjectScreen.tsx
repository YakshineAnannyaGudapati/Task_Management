import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import TopNavBar from '../layout/TopNavBar';
import type { Project, Sprint } from '../../constants/projectData';
import { nameForSearch, nameToUrl } from '../../utils/urlUtils';
import useAuth from '../../hooks/useAuth';
import api from '../../api';
import SprintsTab from './SprintsTab';
import CreateSprintDialog from '../layout/CreateSprintDialog';

const ProjectScreen = () => {
  const { projectName } = useParams<{ projectName: string }>();
  const navigate = useNavigate();
  const [project, setProject] = useState<Project | null>(null);
  const [sprints, setSprints] = useState<Sprint[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const [showCreateSprintDialog, setShowCreateSprintDialog] = useState(false);
  const [showCompleteDialog, setShowCompleteDialog] = useState(false);
  const [completing, setCompleting] = useState(false);
  // Complete project handler
  const handleCompleteProject = async () => {
    if (!project?.id) return;
    setCompleting(true);
    try {
      await api.put(`/projects/${project.id}`, { status: 'completed', completed_at: new Date().toISOString() });
      setProject((prev) => prev ? { ...prev, status: 'completed', completedAt: new Date().toISOString() } : prev);
      setShowCompleteDialog(false);
    } catch (err) {
      console.error('Failed to complete project', err);
    } finally {
      setCompleting(false);
    }
  };

  const { user } = useAuth();
  const rolesLower = Array.isArray(user?.roles) ? user.roles.map((r: string) => String(r).toLowerCase()) : [];
  const canCreateSprint = rolesLower.includes('admin') || rolesLower.includes('scrum_master') || rolesLower.includes('manager');

  // Fetch project by name
  useEffect(() => {
    if (!projectName) return;
    setLoading(true);
    setError(null);
    const searchProjectName = nameForSearch(projectName);
    api.get(`/projects/search?name=${encodeURIComponent(searchProjectName)}`)
      .then(res => {
        const p = res.data.data[0] || null;
        setProject(p);
        if (p) {
          api.get(`/sprints?projectId=${p.id}`)
            .then(sRes => {
              const mapped = (sRes.data.data || []).map((s: any) => ({
                ...s,
                startDate: s.start_date,
                endDate: s.end_date,
              }));
              setSprints(mapped);
            })
            .catch(() => setSprints([]));
        }
      })
      .catch(err => setError(err?.response?.data?.message || 'Failed to fetch project'))
      .finally(() => setLoading(false));
  }, [projectName]);

  // Handle adding a new sprint
  const createSprint = async (data: { name: string; startDate: string; endDate: string; description?: string }) => {
    if (!project?.id) return;
    try {
      const res = await api.post('/sprints', {
        project_id: project.id,
        name: data.name,
        start_date: data.startDate || null,
        end_date: data.endDate || null,
        description: data.description || null,
      });
      const dto = res.data;
      const mappedSprint: Sprint = {
        id: dto.id,
        name: dto.name,
        projectId: dto.project_id || project.id,
        status: dto.status || 'planning',
        startDate: dto.start_date || '',
        endDate: dto.end_date || '',
        totalTasks: dto.total_tasks ?? 0,
        completedTasks: dto.completed_tasks ?? 0,
        description: dto.description || '',
      };
      setSprints(prev => [mappedSprint, ...prev]);
    } catch (err: any) {
      console.error(err);
    }
  };

  const updateSprint = async (id: string, payload: any) => {
    try {
      await api.put(`/sprints/${id}`, {
        name: payload.name,
        start_date: payload.startDate || null,
        end_date: payload.endDate || null,
        description: payload.description || null,
      });
      if (project?.id) {
        const sRes = await api.get(`/sprints?projectId=${project.id}`);
        const mapped = (sRes.data.data || []).map((s: any) => ({
          ...s,
          startDate: s.start_date,
          endDate: s.end_date,
        }));
        setSprints(mapped);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const deleteSprint = async (id: string) => {
    try {
      await api.delete(`/sprints/${id}`);
      setSprints(prev => prev.filter(s => s.id !== id));
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) return (
    <div className="min-h-screen bg-gray-50">
      <TopNavBar />
      <div className="w-full px-4 py-8 flex justify-center items-center min-h-[40vh]">Loading project...</div>
    </div>
  );

  if (error) return (
    <div className="min-h-screen bg-gray-50">
      <TopNavBar />
      <div className="w-full px-4 py-8 flex justify-center items-center min-h-[40vh] text-red-600">{error}</div>
    </div>
  );

  if (!project) return (
    <div className="min-h-screen bg-gray-50">
      <TopNavBar />
      <div className="w-full px-4 py-8 flex justify-center items-center min-h-[40vh] text-gray-600">Project not found</div>
    </div>
  );

  const renderContent = () => (
    <div>
      <SprintsTab
        sprints={sprints}
        onSprintClick={(s: Sprint) => navigate(`/dashboard/${nameToUrl(project.name)}/${nameToUrl(s.name)}`)}
  onCreateSprint={canCreateSprint && String(project?.status).toLowerCase() !== 'completed' ? () => setShowCreateSprintDialog(true) : undefined}
        onUpdateSprint={updateSprint}
        onDeleteSprint={deleteSprint}
  projectStatus={project?.status}
      />
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50">
      <TopNavBar />
      <div className="bg-gray-100 border-b border-gray-200 w-screen">
        <div className="w-full px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-2">
            <div className="flex items-center gap-2 text-sm font-medium text-gray-800">
              <button onClick={() => navigate('/dashboard')} className="hover:text-blue-600 transition-colors">Projects</button>
              <span>/</span>
              <span className="text-gray-900">{project.name}</span>
            </div>
            {/* ✅ Show Create Sprint button only if sprints > 0 */}
            <div className="flex gap-2">
              {user?.roles?.some((r: string) => ['admin', 'manager', 'scrum_master'].includes(r)) && sprints.length > 0 && String(project?.status).toLowerCase() !== 'completed' && (
                <button
                  onClick={() => setShowCreateSprintDialog(true)}
                  className="px-3 py-1 bg-blue-600 text-white text-sm rounded-md hover:bg-blue-700"
                >
                  Create Sprint
                </button>
              )}
              {/* Complete Project button, only if not already completed */}
              {/* {user?.roles?.some((r: string) => ['admin', 'scrum_master'].includes(r)) && project?.status !== 'completed' && (
                <button
                  onClick={() => setShowCompleteDialog(true)}
                  className="px-3 py-1 bg-green-600 text-white text-sm rounded-md hover:bg-green-700"
                >
                  Complete Project
                </button>
              )} */}
            </div>
      {/* Complete Project Confirmation Dialog */}
      {showCompleteDialog && (
        <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-40 z-50">
          <div className="bg-white p-6 rounded-lg shadow-lg w-80">
            <h3 className="text-lg font-semibold mb-3">Complete Project</h3>
            <p className="text-gray-700 mb-4">Are you sure you want to mark this project as complete? This action cannot be undone.</p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowCompleteDialog(false)}
                className="px-3 py-1 border rounded"
                disabled={completing}
              >
                Cancel
              </button>
              <button
                onClick={handleCompleteProject}
                className="px-3 py-1 bg-green-600 text-white rounded"
                disabled={completing}
              >
                {completing ? 'Completing...' : 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
          </div>
        </div>
      </div>

      <div className="w-full px-4 sm:px-6 lg:px-8 py-4">{renderContent()}</div>

      {/* Create Sprint Dialog */}
      {showCreateSprintDialog && (
        <CreateSprintDialog
          isOpen={showCreateSprintDialog}
          onClose={() => setShowCreateSprintDialog(false)}
          projectId={project.id}
          onCreate={(sprintData: any) => {
            createSprint(sprintData);
            setShowCreateSprintDialog(false);
          }}
        />
      )}
    </div>
  );
};

export default ProjectScreen;
