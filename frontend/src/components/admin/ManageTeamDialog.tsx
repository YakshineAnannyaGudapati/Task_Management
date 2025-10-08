import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import api from '../../api';
import { toast } from '../../lib/toast';
import type { User } from '../../types';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onAdded?: () => void;
  initialProjectId?: string | null;
}

const ManageTeamDialog = ({ isOpen, onClose, onAdded, initialProjectId = null }: Props) => {
  const [projects, setProjects] = useState<any[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [selectedProject, setSelectedProject] = useState<string>('');
  const [selectedUser, setSelectedUser] = useState<string>('');
  const [role, setRole] = useState<string>('employee');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const pRes = await api.get('/projects');
        const projectsFromApi = Array.isArray(pRes.data.data) ? pRes.data.data : [];
        setProjects(projectsFromApi);

        const uRes = await api.get('/users?page=1&limit=100');
        setUsers(uRes.data?.data || []);

        // Prefer the provided initialProjectId (from ManageTeam) when available
        if (initialProjectId) {
          // If the project exists in the fetched list, select it; otherwise fallback to first
          const found = projectsFromApi.find((pp: any) => pp.id === initialProjectId);
          setSelectedProject(found ? found.id : (projectsFromApi.length > 0 ? projectsFromApi[0].id : ''));
        } else if (projectsFromApi.length > 0) setSelectedProject(projectsFromApi[0].id);
        if (uRes.data?.data?.length > 0) setSelectedUser(uRes.data.data[0].id);
      } catch (err: any) {
        setError(err?.response?.data?.message || 'Failed to load data');
      } finally {
        setLoading(false);
      }
    })();
  }, [isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProject || !selectedUser) {
      setError('Please select project and user');
      return;
    }
    // Ensure selected project's status allows adding members
  const proj = projects.find((p) => p.id === selectedProject);
  const pStatus = proj?.status ? String(proj.status).toLowerCase().trim() : '';
  if (pStatus === 'completed' || pStatus === 'done') {
      setError('Cannot add members to a completed project');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await api.post(`/projects/${selectedProject}/team`, {
        user_id: selectedUser,
        role,
      });
  toast('Member added.', { type: 'success' });
  onAdded && onAdded();
  onClose();
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to add member');
  toast('Failed to add member.', { type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-blue-600">Team Settings</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {loading && <div className="text-blue-600 font-medium">Loading...</div>}
          {error && <div className="text-red-600 font-medium">{error}</div>}

          {/* Project Select */}
          <div>
            <label htmlFor="project" className="block text-sm font-medium text-blue-600 mb-2">
              Select Project
            </label>
            <select
              id="project"
              value={selectedProject}
              onChange={(e) => setSelectedProject(e.target.value)}
              className="w-full px-4 py-2 border border-blue-300 rounded-lg focus:ring-2 focus:ring-blue-400 focus:border-blue-500"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>

          {/* User Select */}
          <div>
            <label htmlFor="user" className="block text-sm font-medium text-blue-600 mb-2">
              Select User
            </label>
            <select
              id="user"
              value={selectedUser}
              onChange={(e) => setSelectedUser(e.target.value)}
              className="w-full px-4 py-2 border border-blue-300 rounded-lg focus:ring-2 focus:ring-blue-400 focus:border-blue-500"
            >
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {(u as any).first_name || (u as any).firstName} {(u as any).last_name || (u as any).lastName} ({u.email})
                </option>
              ))}
            </select>
          </div>

          {/* Role Select */}
          <div>
            <label htmlFor="role" className="block text-sm font-medium text-blue-600 mb-2">
              Role
            </label>
            <select
              id="role"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full px-4 py-2 border border-blue-300 rounded-lg focus:ring-2 focus:ring-blue-400 focus:border-blue-500"
            >
              <option value="employee">Employee</option>
              <option value="scrum_master">Scrum Master</option>
              <option value="manager">Manager</option>
              <option value="admin">Admin</option>
            </select>
          </div>

          {/* Buttons */}
          <div className="flex items-center justify-end space-x-3 pt-4 border-t border-gray-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-blue-600 bg-blue-100 rounded-lg hover:bg-blue-200 font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium disabled:opacity-50"
              disabled={loading}
            >
              {loading ? 'Adding...' : 'Add Member'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ManageTeamDialog;