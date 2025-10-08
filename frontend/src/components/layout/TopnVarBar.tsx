import { useState } from 'react';
import { useSelector } from 'react-redux';
import useAuth from '../../hooks/useAuth';
import logoUrl from '../../assets/Quanteon Solutions.png';
import { useLocation, useNavigate } from 'react-router-dom';
import { Settings } from 'lucide-react';

const TopNavBar = () => {
  const user = useSelector((state: any) => state.auth.user);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const { signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  // Show settings only to admin or manager users when on /dashboard
  const showSettings =
    location.pathname === '/dashboard' &&
    user?.roles?.some((r: string) => ['admin', 'manager'].includes(r.toLowerCase()));

  return (
    <nav className="w-full bg-white shadow flex items-center justify-between px-4 md:px-6 py-2.5 text-black">
      {/* Left */}
      <div className="flex items-center">
        <img
          src={logoUrl}
          alt="Quanteon Solutions"
          className="w-24 h-8 object-contain"
        />
      </div>

      {/* Right */}
      <div className="flex items-center ml-auto gap-2">
        {showSettings && (
          <button
            aria-label="Settings"
            title="Manage Users"
            className="p-2 rounded-full hover:bg-gray-100"
            onClick={() => navigate('/admin/manageusers')}
          >
            <Settings className="w-5 h-5" />
          </button>
        )}
        <div className="relative">
          {user && user.profileImage ? (
            <img
              src={`${import.meta.env.VITE_API_URL || 'http://localhost:4000'}${user.profileImage}`}
              alt="User"
              className="w-10 h-10 rounded-full border-2 border-white cursor-pointer object-cover"
              onClick={() => setShowUserMenu((v) => !v)}
              onError={(e) => {
                console.error('Failed to load profile image:', user.profileImage);
                e.currentTarget.onerror = null;  // Prevent infinite loop
                e.currentTarget.src = '/src/assets/avatar1.jpg';
              }}
            />
          ) : user ? (
            <div
              className="w-10 h-10 rounded-full border-2 border-white bg-blue-500 flex items-center justify-center font-bold text-lg text-white cursor-pointer"
              onClick={() => setShowUserMenu((v) => !v)}
            >
              {user.firstName?.[0]}
              {user.lastName?.[0]}
            </div>
          ) : (
            <img
              src="/src/assets/avatar1.jpg"
              alt="Default User"
              className="w-10 h-10 rounded-full border-2 border-white"
            />
          )}

          {showUserMenu && (
            <div className="absolute right-0 mt-2 w-48 bg-white rounded-md shadow-lg py-1 border border-gray-200 z-50">
              <div className="px-4 py-2 text-sm text-gray-700 border-b border-gray-200">
                {user?.firstName} {user?.lastName}
              </div>
              <button
                onClick={() => {
                  signOut();
                  setShowUserMenu(false);
                }}
                className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
              >
                Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
};

export default TopNavBar;
