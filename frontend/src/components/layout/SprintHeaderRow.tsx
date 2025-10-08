import { sprintTitle } from '../../constants/kanbanData';
import { Input } from '../ui/input';
import { Button } from '../ui/button';
import { useNavigate } from 'react-router-dom';
import avatar3 from '../../assets/avatar3.jpeg';
import avatar4 from '../../assets/avatar4.jpeg';
import avatar5 from '../../assets/avatar5.jpg';

interface UserBrief {
  id: string;
  first_name?: string;
  last_name?: string;
  avatar?: string;
}

export default function SprintHeaderRow({ users }: { users?: UserBrief[] }) {
  const navigate = useNavigate();
  const visible = (users && users.length > 0) ? users.slice(0, 3) : null;
  const remaining = users && users.length > 3 ? users.length - 3 : 0;
  const getInitials = (u: UserBrief) => {
    const f = u.first_name || '';
    const l = u.last_name || '';
    const parts = (f + ' ' + l).trim().split(/\s+/).filter(Boolean);
    return ((parts[0]?.[0] || '') + (parts[1]?.[0] || '')).toUpperCase() || '?';
  };

  return (
    <div className="w-screen py-3 md:py-4 bg-white border-b">
      {/* Top row: breadcrumb left, button right */}
      <div className="flex justify-between items-center w-full mb-3 px-2 md:px-4">
        <h2 className="text-sm md:text-base font-medium text-gray-800">
          <button 
            onClick={() => navigate('/dashboard')} 
            className="hover:text-blue-600 transition-colors"
          >
            Projects
          </button>
          {' / '}
          <span className="font-semibold">{sprintTitle}</span>
        </h2>
        <div className="flex justify-end">
  <Button className="px-3 md:px-4 py-1 font-medium shadow bg-[#0052CC] text-white hover:bg-blue-700 text-sm">
    + Create Sprint
  </Button>
</div>

      </div>

      {/* Second row: search+avatars left, filters right */}
      <div className="flex justify-between items-center w-full px-2 md:px-4">
        {/* Left side */}
        <div className="flex items-center gap-2">
          <Input
            placeholder="Search tasks..."
            className="w-36 md:w-48 h-8 text-sm"
          />
          <div className="flex items-center -space-x-2 ml-2">
            {visible ? (
              <>
                {visible.map((u) => (
                  <div key={u.id} className="w-8 h-8 rounded-full border-2 border-white shadow overflow-hidden bg-gray-100 flex items-center justify-center text-xs text-gray-700">
                    {u.avatar ? <img src={u.avatar} alt={`${u.first_name || ''} ${u.last_name || ''}`} className="w-full h-full object-cover" /> : <span className="font-medium">{getInitials(u)}</span>}
                  </div>
                ))}
                {remaining > 0 && (
                  <span className="ml-3 px-2 py-1 rounded-full bg-gray-200 text-gray-700 text-xs font-medium">+{remaining}</span>
                )}
              </>
            ) : (
              <>
                <img src={avatar3} alt="Avatar3" className="w-8 h-8 rounded-full border-2 border-white shadow" />
                <img src={avatar4} alt="Avatar4" className="w-8 h-8 rounded-full border-2 border-white shadow" />
                <img src={avatar5} alt="Avatar5" className="w-8 h-8 rounded-full border-2 border-white shadow" />
                <span className="ml-3 px-2 py-1 rounded-full bg-gray-200 text-gray-700 text-xs font-medium">+3</span>
              </>
            )}
          </div>
        </div>

        {/* Right side */}
        <select className="px-2 py-1 rounded-lg border border-gray-300 text-sm w-auto max-w-[180px]">
          <option>Quick Filters</option>
        </select>
      </div>
    </div>
  );
}
