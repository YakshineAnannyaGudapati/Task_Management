import { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import useAuth from '../../hooks/useAuth';
import logoUrl from '../../assets/Quanteon Solutions.png';
import { useNavigate } from 'react-router-dom';
import { Settings, Users } from 'lucide-react';

const TopNavBar = () => {
  const user = useSelector((state: any) => state.auth.user);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showSettingsMenu, setShowSettingsMenu] = useState(false);
  const { signOut } = useAuth();
  const navigate = useNavigate();

  // Only show settings to admin or manager users
  const rolesLower = Array.isArray(user?.roles)
    ? user.roles.map((r: string) => String(r).toLowerCase())
    : [];
  const isAdmin = rolesLower.includes('admin');
  const isManager = rolesLower.includes('manager');
  const showSettings = isAdmin || isManager;

  useEffect(() => {
    function onDocClick(e: any) {
      try {
        const path: any[] =
          typeof e.composedPath === 'function'
            ? e.composedPath()
            : e.path || [];
        let inside = false;
        for (const node of path) {
          if (!node || !(node instanceof Element)) continue;
          const el = node as Element;
          if (el.classList && el.classList.contains('topnav-menu')) {
            inside = true;
            break;
          }
          if (el.hasAttribute && el.hasAttribute('data-topnav-button')) {
            inside = true;
            break;
          }
        }
        if (!inside) {
          setShowProfileMenu(false);
          setShowSettingsMenu(false);
        }
      } catch (err) {
        const t = e.target as HTMLElement;
        if (
          !t.closest('.topnav-menu') &&
          !t.closest('[data-topnav-button]')
        ) {
          setShowProfileMenu(false);
          setShowSettingsMenu(false);
        }
      }
    }

    document.addEventListener('click', onDocClick);
    return () => document.removeEventListener('click', onDocClick);
  }, []);

  const apiBase = (
    import.meta.env.VITE_API_URL || 'http://localhost:4000'
  ).replace(/\/$/, '');
  const getProfileImageUrl = (profileImage?: string) => {
    if (!profileImage) return null;
    let p = profileImage;
    if (p.startsWith('/public')) p = p.replace(/^\/public/, '');
    if (!p.startsWith('/')) p = '/' + p;
    return `${apiBase}${p}`;
  };
  const profileImageUrl = getProfileImageUrl(user?.profileImage);

  return (
    <nav className="w-full bg-white shadow flex items-center justify-between px-4 md:px-6 py-2.5 text-black">
      <div className="flex items-center">
        <img
          src={logoUrl}
          alt="Quanteon Solutions"
          className="w-24 h-8 object-contain"
        />
      </div>

      <div className="flex items-center ml-auto gap-2">
        {showSettings && (
          <div className="relative">
            <button
              data-topnav-button
              aria-label="Settings"
              title="Settings"
              className="p-2 rounded-full hover:bg-gray-100"
              onClick={() => {
                setShowSettingsMenu((v) => !v);
                setShowProfileMenu(false); // close profile if open
              }}
            >
              <Settings className="w-5 h-5" />
            </button>
            {showSettingsMenu && (
              <div className="absolute right-12 mt-2 w-48 bg-white rounded-md shadow-lg py-1 border border-gray-200 z-50 topnav-menu">
                {isAdmin && (
                  <button
                    className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 flex items-center gap-2"
                    onClick={() => {
                      setShowSettingsMenu(false);
                      navigate('/admin/manageusers');
                    }}
                  >
                    <Users className="w-4 h-4" /> Manage Users
                  </button>
                )}

                {(isAdmin || isManager) && (
                  <button
                    className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 flex items-center gap-2"
                    onClick={() => {
                      setShowSettingsMenu(false);
                      navigate('/admin/manageteam');
                    }}
                  >
                    <Users className="w-4 h-4" /> Manage Team
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        <div className="relative">
          {user && user.profileImage ? (
            <img
              data-topnav-button
              src={profileImageUrl || '/src/assets/avatar1.jpg'}
              alt="User"
              className="w-10 h-10 rounded-full border-2 border-white cursor-pointer object-cover"
              onClick={() => {
                setShowProfileMenu((v) => !v);
                setShowSettingsMenu(false);
              }}
              onError={(e) => {
                console.error(
                  'Failed to load profile image:',
                  user.profileImage
                );
                e.currentTarget.onerror = null;
                e.currentTarget.src = '/src/assets/avatar1.jpg';
              }}
            />
          ) : user ? (
            <div
              data-topnav-button
              className="w-10 h-10 rounded-full border-2 border-white bg-blue-500 flex items-center justify-center font-bold text-lg text-white cursor-pointer"
              onClick={() => {
                setShowProfileMenu((v) => !v);
                setShowSettingsMenu(false);
              }}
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

          {showProfileMenu && (
            <div className="absolute right-0 mt-3 w-48 bg-white rounded-md shadow-lg py-1 border border-gray-200 z-60 topnav-menu">
              <div className="px-4 py-3 border-b border-gray-200">
                <p className="text-sm font-semibold text-gray-900">
                  {user?.firstName} {user?.lastName}
                </p>
                <p className="text-xs text-gray-500 capitalize">
                  {Array.isArray(user?.roles) ? user.roles[0] : ''}
                </p>
              </div>
              <button
                onClick={() => {
                  signOut();
                  setShowProfileMenu(false);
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
