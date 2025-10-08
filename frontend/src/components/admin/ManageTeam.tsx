import { useState, useEffect, useRef } from 'react';
import TopNavBar from '../layout/TopNavBar';
import { Link } from 'react-router-dom';
import api from '../../api';
import { toast } from '../../lib/toast';
import ManageTeamDialog from './ManageTeamDialog';
import { useAuth } from '../../hooks/useAuth';

interface TeamMember {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  role: string;
  status: string;
}

interface Project {
  id: string;
  name: string;
  description?: string;
  status?: string;
}

export default function ManageTeam() {
  const { user: currentUser } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(false);
  const [confirmRemoveUserId, setConfirmRemoveUserId] = useState<string | null>(null);
  const [showAddDialog, setShowAddDialog] = useState(false);

  const didFetchProjects = useRef(false);

  // Fetch all projects
  const fetchProjects = async () => {
    try {
      const res = await api.get('/projects');
      const projectsFromApi = Array.isArray(res.data.data) ? res.data.data : [];
      console.log('📁 Projects fetched:', projectsFromApi);
      setProjects(projectsFromApi);
  // do not auto-select a project; user should pick one
    } catch (err) {
      console.error('❌ Failed to fetch projects:', err);
    }
  };

  // Fetch team members for selected project
  const fetchTeam = async () => {
    if (!selectedProjectId) return;
    setLoading(true);
    try {
      const res = await api.get(`/projects/${selectedProjectId}/team`);
      console.log('📦 Raw team API response:', res.data);

      let mappedTeam: TeamMember[] =
        res.data?.data?.map((t: any) => {
          const uid = t.user?.id || t.id;
          let first = t.user?.first_name || t.user?.firstName || '';
          let last = t.user?.last_name || t.user?.lastName || '';
          if (!first && !last && t.user?.email) {
            const local = (t.user.email.split('@')[0] || '').replace(/[^a-zA-Z0-9._-]/g, ' ');
            const parts = local.split(/[._\-\s]+/).filter(Boolean);
            first = parts[0] ? parts[0].charAt(0).toUpperCase() + parts[0].slice(1) : '';
            last = parts.length > 1 ? parts.slice(1).map((p: string) => p.charAt(0).toUpperCase() + p.slice(1)).join(' ') : '';
          }
          return {
            id: uid,
            first_name: first,
            last_name: last,
            email: t.user?.email || '',
            role: t.role || 'employee',
            status: t.status || 'active',
          };
        }) || [];

      // Deduplicate by user id (keep first occurrence)
      const byId = new Map<string, TeamMember>();
      for (const m of mappedTeam) {
        if (!m || !m.id) continue;
        if (!byId.has(m.id)) byId.set(m.id, m);
      }
      mappedTeam = Array.from(byId.values());

      console.log('✅ Final mapped team members (deduped):', mappedTeam);
      setTeamMembers(mappedTeam);
    } catch (err) {
      console.error('❌ Failed to load team:', err);
      setTeamMembers([]);
    } finally {
      setLoading(false);
    }
  };

  // Fetch projects on first render
  useEffect(() => {
    if (didFetchProjects.current) return;
    didFetchProjects.current = true;
    fetchProjects();
  }, []);

  // Fetch team whenever selected project changes
  useEffect(() => {
    if (!selectedProjectId) return;
    fetchTeam();
  }, [selectedProjectId]);

  // Remove member handler
  const handleRemove = async (userId: string) => {
    if (!selectedProjectId) return;
    // Prevent removing admin users even if UI attempted to call this
    const member = teamMembers.find(m => String(m.id) === String(userId));
    if (member && member.role && String(member.role).toLowerCase() === 'admin') {
      toast('Cannot remove admin users.', { type: 'error' });
      setConfirmRemoveUserId(null);
      return;
    }
    try {
      await api.delete(`/projects/${selectedProjectId}/team/${userId}`);
      toast('Member removed.', { type: 'success' });
      fetchTeam();
    } catch (err) {
      console.error('❌ Failed to remove member:', err);
      toast('Failed to remove member.', { type: 'error' });
    } finally {
      setConfirmRemoveUserId(null);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <TopNavBar />
      <div className="w-full py-6 px-8">
        {/* Breadcrumb */}
        <nav className="flex mb-6 text-sm text-gray-600" aria-label="Breadcrumb">
          <ol className="inline-flex items-center space-x-1">
            <li>
              <Link
                to="/dashboard"
                className="text-indigo-600 hover:text-indigo-800"
              >
                Projects
              </Link>
            </li>
            <li>
              <span className="mx-2 text-gray-400">/</span>
            </li>
            <li className="text-gray-500">Manage Team</li>
          </ol>
        </nav>

        {/* Header */}
        <div className="mb-6 flex flex-col sm:flex-row items-start sm:items-center gap-3">
          <h1 className="text-2xl font-semibold text-blue-600">Manage Team</h1>
          <select
            value={selectedProjectId || ''}
            onChange={(e) => setSelectedProjectId(e.target.value)}
            className="border rounded px-2 py-1 text-sm sm:ml-4"
          >
            <option value="">Select any project</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <div className="sm:ml-auto">
            {(() => {
              const sel = projects.find((p) => p.id === selectedProjectId);
              const status = sel?.status ? String(sel.status).toLowerCase() : '';
              const disabled: boolean = Boolean(status && (status === 'completed' || status === 'done'));
              return (
                <button
                  onClick={() => !disabled && setShowAddDialog(true)}
                  className={`px-3 py-2 text-white rounded-md text-sm ${disabled ? 'bg-gray-300 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700'}`}
                  disabled={disabled}
                  title={disabled ? 'Cannot add members to an incomplete/completed project' : 'Add Member'}
                >
                  Add Member
                </button>
              );
            })()}
          </div>
        </div>

        {/* Team Table */}
        <div className="bg-white shadow sm:rounded-lg p-4 overflow-x-auto">
          {loading ? (
            <div className="text-sm text-gray-500">Loading...</div>
          ) : teamMembers.length === 0 ? (
            <div className="text-sm text-gray-600">No team members yet.</div>
          ) : (
            <table className="min-w-full divide-y divide-gray-200 text-sm">
              <thead>
                <tr className="bg-gray-50 text-blue-600">
                  <th className="px-4 py-2 text-left">Name</th>
                  <th className="px-4 py-2 text-left">Email</th>
                  <th className="px-4 py-2 text-left">Role</th>
                  <th className="px-4 py-2 text-left">Status</th>
                  <th className="px-4 py-2 text-left">Actions</th>
                </tr>
              </thead>
              <tbody>
                {teamMembers.map((m) => (
                  <tr key={m.id} className="border-t">
                    <td className="px-4 py-3">
                      {m.first_name} {m.last_name} {String(m.id) === String(currentUser?.id) && <span className="text-xs text-gray-500">(You)</span>}
                    </td>
                    <td className="px-4 py-3">{m.email}</td>
                    <td className="px-4 py-3">{m.role}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-1 rounded-full text-xs ${
                          m.status === 'active'
                            ? 'bg-green-100 text-green-800'
                            : m.status === 'pending'
                            ? 'bg-yellow-100 text-yellow-800'
                            : 'bg-gray-100 text-gray-800'
                        }`}
                      >
                        {(m.status || '').toString().toUpperCase()}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {(() => {
                        const sel = projects.find((p) => p.id === selectedProjectId);
                        const status = sel?.status ? String(sel.status).toLowerCase() : '';
                        const disabled: boolean = Boolean(status && (status === 'completed' || status === 'done' || status === 'inactive' || status === 'archived'));
                        return (
                          <>
                            {m.role && m.role.toLowerCase() === 'admin' ? (
                              <button
                                className="text-gray-400 cursor-not-allowed"
                                disabled
                                title="Cannot remove admin users"
                              >
                                Remove
                              </button>
                            ) : (
                              <button
                                onClick={() => !disabled && setConfirmRemoveUserId(m.id)}
                                className={`text-red-600 hover:underline ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
                                disabled={disabled}
                                title={disabled ? 'Cannot remove members from completed projects' : 'Remove'}
                              >
                                Remove
                              </button>
                            )}
                          </>
                        );
                      })()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Add Member Dialog */}
        {showAddDialog && (
          <ManageTeamDialog
              isOpen={showAddDialog}
              initialProjectId={selectedProjectId}
              onClose={() => setShowAddDialog(false)}
              onAdded={() => {
                setShowAddDialog(false);
                fetchTeam();
              }}
            />
        )}

        {/* Confirm Remove Modal */}
        {confirmRemoveUserId && (
          <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div className="absolute inset-0 bg-black/30" onClick={() => setConfirmRemoveUserId(null)} />
            <div className="bg-white rounded shadow p-4 z-60 w-full max-w-sm border border-gray-200">
              <div className="font-semibold mb-2">Remove team member?</div>
              <div className="text-sm text-gray-600 mb-4">This will remove the member from the selected project. Are you sure?</div>
              <div className="flex justify-end gap-2">
                <button className="px-3 py-1 bg-gray-100 rounded" onClick={() => setConfirmRemoveUserId(null)}>Cancel</button>
                <button className="px-3 py-1 bg-red-600 text-white rounded" onClick={() => handleRemove(confirmRemoveUserId)}>Remove</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
