import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import api from '../../api';
import type { User } from '../../types';

interface AddTeamMemberDialogProps {
  isOpen: boolean;
  onClose: () => void;
  projectId: string;
  onMemberAdded: () => void;
}

const AddTeamMemberDialog = ({ isOpen, onClose, projectId, onMemberAdded }: AddTeamMemberDialogProps) => {
  const [users, setUsers] = useState<User[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<string>('');
  const [selectedRole, setSelectedRole] = useState<string>('employee'); // Default role
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    const fetchUsers = async () => {
      setLoading(true);
      setError(null);
      try {
        const usersRes = await api.get('/users?page=1&limit=100');
        setUsers(usersRes.data?.data || []);
        
        if (usersRes.data?.data?.length > 0) {
          setSelectedUserId(usersRes.data.data[0].id);
        }
      } catch (err: any) {
        setError(err?.response?.data?.message || 'Failed to fetch users');
      } finally {
        setLoading(false);
      }
    };

    fetchUsers();
  }, [isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUserId) {
      setError('Please select a user.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      await api.post(`/projects/${projectId}/team`, {
        user_id: selectedUserId,
        role: selectedRole, // Include the selected role
      });
      onMemberAdded();
      onClose();
      // Reset form
      setSelectedUserId(users[0]?.id || '');
      setSelectedRole('employee'); // Reset role to default
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to add team member');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900">Add Team Member</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {loading && <div className="text-blue-600">Loading...</div>}
          {error && <div className="text-red-600">{error}</div>}

          <div>
            <label htmlFor="user" className="block text-sm font-medium text-gray-700 mb-2">
              Select User
            </label>
            <select
              id="user"
              name="user"
              value={selectedUserId}
              onChange={(e) => setSelectedUserId(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors"
              required
            >
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {(u as any).first_name || (u as any).firstName} {(u as any).last_name || (u as any).lastName} ({u.email})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="role" className="block text-sm font-medium text-gray-700 mb-2">
              Select Role
            </label>
            <select
              id="role"
              name="role"
              value={selectedRole}
              onChange={(e) => setSelectedRole(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors"
              required
            >
              <option value="employee">Employee</option>
              <option value="scrum_master">Scrum Master</option>
              <option value="manager">Manager</option>
              <option value="admin">Admin</option>
            </select>
          </div>

          <div className="flex items-center justify-end space-x-3 pt-4 border-t border-gray-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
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

export default AddTeamMemberDialog;