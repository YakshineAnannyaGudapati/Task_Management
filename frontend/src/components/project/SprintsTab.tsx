import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import type { Sprint } from '../../constants/projectData';

export default function SprintsTab({
  sprints,
  onSprintClick,
  onUpdateSprint,
  onDeleteSprint,
  onCreateSprint, // optional
  projectStatus, // optional prop used to determine if create actions should be shown
}: {
  sprints: Sprint[];
  onSprintClick: (s: Sprint) => void;
  onUpdateSprint?: (id: string, payload: any) => Promise<void>;
  onDeleteSprint?: (id: string) => Promise<void>;
  onCreateSprint?: () => void; // optional
  projectStatus?: string | null;
}) {
  const { user } = useAuth();
  const rolesLower = Array.isArray(user?.roles) ? user.roles.map((r: string) => String(r).toLowerCase()) : [];
  const hideEditDelete = rolesLower.includes('employee'); // Only hide for employees
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showEdit, setShowEdit] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [showMenuId, setShowMenuId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({
    name: '',
    startDate: '',
    endDate: '',
  });

  const menuRef = useRef<HTMLDivElement>(null);

  // ✅ Close menu when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setShowMenuId(null);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleEditClick = (e: React.MouseEvent, s: Sprint) => {
    e.stopPropagation();
    setEditingId(s.id);
    setEditForm({
      name: s.name,
      startDate: s.startDate,
      endDate: s.endDate,
    });
    setShowEdit(true);
    setShowMenuId(null);
  };

  const handleUpdate = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!editingId || !onUpdateSprint) return;
    try {
      await onUpdateSprint(editingId, editForm);
      setShowEdit(false);
      setEditingId(null);
    } catch (error) {
      console.error('Failed to update sprint:', error);
    }
  };

  const handleDelete = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!editingId || !onDeleteSprint) return;
    try {
      await onDeleteSprint(editingId);
    } catch (error) {
      console.error('Failed to delete sprint:', error);
    } finally {
      setShowDelete(false);
      setEditingId(null);
    }
  };

  const projectCompleted = projectStatus && String(projectStatus).toLowerCase() === 'completed';

  if (!sprints || sprints.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-[70vh] text-center">
        <p className="text-gray-600 text-lg mb-2">No sprints available.</p>
        {!projectCompleted && onCreateSprint ? (
          <span
            onClick={onCreateSprint}
            className="text-blue-600 font-medium underline cursor-pointer hover:text-blue-800"
          >
            Create Sprint
          </span>
        ) : projectCompleted ? (
          <div className="text-sm text-gray-600">This project is completed. No sprints can be created.</div>
        ) : (
          <div className="w-full max-w-2xl">
            <div className="mx-auto bg-white border border-gray-200 rounded-lg p-4 flex flex-col sm:flex-row items-center gap-3">
              <div className="flex-1 text-left">
                <div className="text-sm font-medium text-gray-900">No permission to create sprints</div>
                <div className="text-xs text-gray-600">Only Admins, Scrum Masters, or Managers can create sprints for this project.</div>
              </div>
              <div className="flex-shrink-0">
                <Link to="/admin/manageteam" className="text-blue-600 underline">Manage Team</Link>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="p-6">
      {/* Sprint Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {sprints.map((s) => {
          const isOpen = showMenuId === s.id;
          return (
            <div
              key={s.id}
              className="border rounded-lg p-4 shadow-sm bg-white hover:shadow-md transition cursor-pointer"
              onClick={(e) => {
                // Only navigate if the click is not on the menu or its children
                const target = e.target as HTMLElement;
                if (!target.closest('.sprint-menu')) {
                  onSprintClick(s);
                }
              }}
            >
              <div className="flex justify-between items-start">
                <div>
                  <div className="font-normal text-gray-800">{s.name}</div>
                  <div className="text-sm text-gray-500">
                    {s.startDate} → {s.endDate}
                  </div>
                </div>

                {/* Menu: only render button/menu when allowed */}
                {!hideEditDelete && (
                  <div className="relative sprint-menu" ref={menuRef} onClick={(e) => e.stopPropagation()}>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setShowMenuId(isOpen ? null : s.id);
                      }}
                      className="text-gray-600 hover:text-gray-800"
                    >
                      ⋮
                    </button>

                    {isOpen && (
                      <div className="absolute right-0 mt-2 w-32 bg-white border border-gray-200 rounded-md shadow-lg z-20 py-1" onClick={(e) => e.stopPropagation()}>
                        <button
                          className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleEditClick(e, s);
                          }}
                        >
                          Edit
                        </button>
                        <button
                          className="block w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-gray-100"
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingId(s.id);
                            setShowMenuId(null);
                            setShowDelete(true);
                          }}
                        >
                          Delete
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
{/* Edit Modal */}
{showEdit && (
  <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-40 z-30">
    <div className="bg-white p-6 rounded-lg shadow-lg w-96">
      <h3 className="text-lg font-semibold mb-4">Edit Sprint</h3>

      <label className="block text-sm font-medium text-gray-700 mb-1">
        Sprint Name
      </label>
      <input
        type="text"
        placeholder="Enter sprint name"
        value={editForm.name}
        onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
        className="border p-2 w-full rounded mb-3"
      />

      <label className="block text-sm font-medium text-gray-700 mb-1">
        Start Date
      </label>
      <input
        type="date"
        value={editForm.startDate}
        onChange={(e) =>
          setEditForm({ ...editForm, startDate: e.target.value })
        }
        className="border p-2 w-full rounded mb-3"
      />

      <label className="block text-sm font-medium text-gray-700 mb-1">
        End Date
      </label>
      <input
        type="date"
        value={editForm.endDate}
        onChange={(e) =>
          setEditForm({ ...editForm, endDate: e.target.value })
        }
        className="border p-2 w-full rounded mb-4"
      />

      <div className="flex justify-end gap-3">
        <button
          onClick={() => setShowEdit(false)}
          className="px-3 py-1 border rounded hover:bg-gray-100"
        >
          Cancel
        </button>
        <button
          onClick={(e) => handleUpdate(e)}
          className="px-3 py-1 bg-blue-600 text-white rounded hover:bg-blue-700"
        >
          Save
        </button>
      </div>
    </div>
  </div>
)}

      

      {/* Delete Modal */}
      {showDelete && (
        <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-40 z-30">
          <div className="bg-white p-6 rounded-lg shadow-lg w-80">
            <h3 className="text-lg font-semibold mb-3">Delete Sprint</h3>
            <p className="text-gray-700 mb-4">
              Are you sure you want to delete this sprint?
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowDelete(false)}
                className="px-3 py-1 border rounded"
              >
                Cancel
              </button>
              <button
                onClick={(e) => handleDelete(e)}
                className="px-3 py-1 bg-red-600 text-white rounded"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
