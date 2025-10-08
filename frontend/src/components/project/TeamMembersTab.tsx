import { useState, useRef, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import type { User } from '../../types';

export default function TeamMembersTab({ teamMembers, canManageTeam, onAddMember, onRemoveMember }: {
  teamMembers: User[];
  canManageTeam: boolean;
  onAddMember: () => void;
  onRemoveMember: (userId: string) => void;
}) {
  const [showMenuId, setShowMenuId] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setShowMenuId(null);
      }
    }
    if (showMenuId) {
      document.addEventListener('mousedown', handleClickOutside);
    } else {
      document.removeEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showMenuId]);

  const { user } = useAuth();
  const isEmployee = !!user?.roles?.includes('employee');

  return (
    <div>
      {teamMembers.length === 0 ? (
        <div className="min-h-[20vh] flex flex-col items-center justify-center text-gray-600">
          <p>No team members yet.</p>
          {canManageTeam && (
            <button onClick={onAddMember} className="mt-2 px-3 py-1 bg-blue-600 text-white rounded-md text-sm">
              Add Member
            </button>
          )}
        </div>
      ) : (
        <div>
          {canManageTeam && (
            <div className="mb-4">
              <button onClick={onAddMember} className="px-3 py-1 bg-blue-600 text-white rounded-md text-sm">
                Add Member
              </button>
            </div>
          )}
          <ul className="space-y-3">
            {teamMembers.map((member) => (
              <li key={member.id} className="bg-white border border-gray-200 rounded-md p-3 flex justify-between items-center relative">
                <div>
                  <div className="font-medium text-gray-800">{member.firstName} {member.lastName}</div>
                  <div className="text-sm text-gray-500">{member.email}</div>
                </div>
                {canManageTeam && !isEmployee && (
                  <div className="relative group" ref={menuRef}>
                    <button className="p-1 rounded-full hover:bg-gray-100" onClick={e => { e.stopPropagation(); setShowMenuId(member.id); }}>
                      <span className="sr-only">Open menu</span>
                      <svg width="20" height="20" fill="none" viewBox="0 0 24 24"><circle cx="5" cy="12" r="2" fill="currentColor"/><circle cx="12" cy="12" r="2" fill="currentColor"/><circle cx="19" cy="12" r="2" fill="currentColor"/></svg>
                    </button>
                    {showMenuId === member.id && (
                      <div className="absolute right-0 mt-2 w-32 bg-white rounded-md shadow-lg py-1 border border-gray-200 z-50">
                        <button className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">Edit</button>
                        <button onClick={() => setConfirmRemoveId(member.id)} className="block w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-100">Remove</button>
                      </div>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
      {/* Confirm Remove Modal */}
      {confirmRemoveId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/30" onClick={() => setConfirmRemoveId(null)} />
          <div className="bg-white rounded shadow p-4 z-60 w-full max-w-sm border border-gray-200">
            <div className="font-semibold mb-2">Remove team member?</div>
            <div className="text-sm text-gray-600 mb-4">This will remove the member from the project. Continue?</div>
            <div className="flex justify-end gap-2">
              <button 
                className="px-3 py-1 bg-gray-100 rounded hover:bg-gray-200 text-gray-700"
                onClick={() => setConfirmRemoveId(null)}
              >
                Cancel
              </button>
              <button 
                className="px-3 py-1 bg-red-600 text-white rounded hover:bg-red-700" 
                onClick={() => { 
                  onRemoveMember(confirmRemoveId); 
                  setConfirmRemoveId(null); 
                }}
              >
                Remove
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}