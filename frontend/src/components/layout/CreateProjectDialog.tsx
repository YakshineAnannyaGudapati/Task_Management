import { useState, useEffect } from 'react';
import api from '../../api';
import { X, Calendar, Users } from 'lucide-react';

interface CreateProjectDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate?: (data: { name: string; description: string; dueDate: string; teamMembers?: string[] }) => void;
}

const CreateProjectDialog = ({ isOpen, onClose, onCreate }: CreateProjectDialogProps) => {

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    dueDate: '',
    teamMembers: [] as string[]
  });
  const [allUsers, setAllUsers] = useState<any[]>([]);
  useEffect(() => {
    if (isOpen) {
      api.get('/users?page=1&limit=100').then(res => setAllUsers(res.data?.data || []));
    }
  }, [isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (onCreate) {
      onCreate({
        name: formData.name,
        description: formData.description,
        dueDate: formData.dueDate,
        teamMembers: formData.teamMembers
      });
    }
    onClose();
    setFormData({
      name: '',
      description: '',
      dueDate: '',
      teamMembers: []
    });
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };



  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900">Create New Project</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          <div>
            <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-2">
              Project Name *
            </label>
            <input
              type="text"
              id="name"
              name="name"
              required
              value={formData.name}
              onChange={handleInputChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors"
              placeholder="Enter project name"
            />
          </div>

          <div>
            <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-2">
              Description
            </label>
            <textarea
              id="description"
              name="description"
              rows={3}
              value={formData.description}
              onChange={handleInputChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors resize-none"
              placeholder="Describe your project"
            />
          </div>

          <div>
            <label htmlFor="dueDate" className="block text-sm font-medium text-gray-700 mb-2">
              <Calendar className="w-4 h-4 inline mr-1" />
              Due Date
            </label>
            <input
              type="date"
              id="dueDate"
              name="dueDate"
              value={formData.dueDate}
              onChange={handleInputChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <Users className="w-4 h-4 inline mr-1" />
              Team Members
            </label>
            <div className="text-sm text-gray-500 mb-2">
              Add team members now or later from project settings.
            </div>
            <div className="grid grid-cols-1 gap-2 max-h-40 overflow-y-auto border rounded p-2">
              {allUsers.filter(u => {
                const roles = Array.isArray(u.roles) ? u.roles.map((r: string) => String(r).toLowerCase()) : [];
                return !roles.includes('admin') && !roles.includes('manager');
              }).map((user) => {
                const id = user.id;
                const checked = formData.teamMembers.includes(id);
                const label = `${user.first_name || user.firstName || ''} ${user.last_name || user.lastName || ''} (${user.email})`;
                return (
                  <label key={id} className="flex items-center gap-2 text-sm">
                    <input type="checkbox" checked={checked} onChange={(e) => {
                      const checked = e.target.checked;
                      setFormData(prev => {
                        const next = new Set(prev.teamMembers);
                        if (checked) next.add(id); else next.delete(id);
                        return { ...prev, teamMembers: Array.from(next) };
                      });
                    }} className="w-4 h-4" />
                    <span className="truncate">{label}</span>
                  </label>
                );
              })}
            </div>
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
            >
              Create Project
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateProjectDialog;
