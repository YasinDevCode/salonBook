import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { ChevronDown, LayoutDashboard, LogOut, Menu, User, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { UserAvatar } from './UserAvatar';

export function Navbar() {
  const { user, logout, loading } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const dashboardPath = user?.role === 'admin' ? '/dashboard/admin' : '/dashboard/customer';
  const profilePath =
    user?.role === 'admin' ? '/dashboard/admin/profile' : '/dashboard/customer/profile';

  useEffect(() => {
    setDropdownOpen(false);
    setMobileOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!dropdownOpen) return;
    const handleClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDropdownOpen(false);
    };
    document.addEventListener('mousedown', handleClick);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClick);
      document.removeEventListener('keydown', handleKey);
    };
  }, [dropdownOpen]);

  const handleLogout = async () => {
    await logout();
    toast.success('You have been signed out.');
    navigate('/');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `whitespace-nowrap shrink-0 py-1 text-sm font-medium transition-colors ${
      isActive
        ? 'text-[#161A18] underline decoration-[#1C3D31] decoration-2 underline-offset-[6px]'
        : 'text-[#4B5650] hover:text-[#161A18]'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-[#DFE4E1] bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single text element brand wordmark */}
        <Link
          to="/"
          className="font-display shrink-0 whitespace-nowrap text-2xl font-semibold tracking-tight text-[#161A18]"
        >
          SalonBook
        </Link>

        {/* Zone 2: Clean single-line navigation links */}
        <nav className="hidden items-center gap-7 md:flex" aria-label="Primary navigation">
          <NavLink to="/" end className={navLinkClass}>
            Home
          </NavLink>
          <NavLink to="/services" className={navLinkClass}>
            Browse Services
          </NavLink>
          {user ? (
            <NavLink to={dashboardPath} className={navLinkClass}>
              Dashboard
            </NavLink>
          ) : (
            <NavLink to="/sign-in" className={navLinkClass}>
              Sign In
            </NavLink>
          )}
        </nav>

        {/* Zone 3: Single primary action or profile dropdown */}
        <div className="hidden shrink-0 items-center md:flex">
          {loading ? (
            <div className="h-9 w-24 animate-pulse rounded bg-[#EEF1EF]" />
          ) : user ? (
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setDropdownOpen((o) => !o)}
                aria-expanded={dropdownOpen}
                aria-haspopup="menu"
                className="flex items-center gap-2.5 rounded-md border border-[#DFE4E1] bg-white py-1.5 pl-2 pr-3 text-sm font-medium text-[#161A18] transition-colors hover:bg-[#F5F7F6]"
              >
                <UserAvatar name={user.name} image={user.image} size="sm" />
                <span className="max-w-[130px] truncate whitespace-nowrap">{user.name}</span>
                <ChevronDown
                  className={`h-4 w-4 text-[#69746E] transition-transform duration-150 ${
                    dropdownOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>

              {dropdownOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-56 rounded-md border border-[#DFE4E1] bg-white py-1.5 shadow-[0_12px_32px_rgba(22,26,24,0.12)]"
                >
                  <div className="border-b border-[#ECEFED] px-3.5 py-2.5">
                    <p className="truncate text-sm font-semibold text-[#161A18]">{user.name}</p>
                    <p className="truncate text-xs text-[#69746E]">{user.email}</p>
                  </div>
                  <Link
                    to={dashboardPath}
                    role="menuitem"
                    className="flex items-center gap-2.5 px-3.5 py-2 text-sm text-[#161A18] transition-colors hover:bg-[#F1F3F2]"
                  >
                    <LayoutDashboard className="h-4 w-4 text-[#69746E]" aria-hidden="true" />
                    Dashboard
                  </Link>
                  <Link
                    to={profilePath}
                    role="menuitem"
                    className="flex items-center gap-2.5 px-3.5 py-2 text-sm text-[#161A18] transition-colors hover:bg-[#F1F3F2]"
                  >
                    <User className="h-4 w-4 text-[#69746E]" aria-hidden="true" />
                    My Profile
                  </Link>
                  <div className="my-1 border-t border-[#ECEFED]" />
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-sm text-[#881337] transition-colors hover:bg-[#FCECEC]"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    Logout
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link
              to="/sign-up"
              className="shrink-0 whitespace-nowrap rounded bg-[#1C3D31] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#142D24]"
            >
              Sign Up
            </Link>
          )}
        </div>

        {/* Mobile menu trigger */}
        <button
          type="button"
          onClick={() => setMobileOpen((o) => !o)}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileOpen}
          className="flex h-11 w-11 items-center justify-center rounded text-[#161A18] transition-colors hover:bg-[#F1F3F2] md:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile navigation panel */}
      {mobileOpen && (
        <div className="border-t border-[#DFE4E1] bg-white px-4 py-4 md:hidden">
          <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                `flex h-11 items-center rounded px-3 text-sm font-medium ${
                  isActive ? 'bg-[#F1F3F2] text-[#161A18]' : 'text-[#4B5650]'
                }`
              }
            >
              Home
            </NavLink>
            <NavLink
              to="/services"
              className={({ isActive }) =>
                `flex h-11 items-center rounded px-3 text-sm font-medium ${
                  isActive ? 'bg-[#F1F3F2] text-[#161A18]' : 'text-[#4B5650]'
                }`
              }
            >
              Browse Services
            </NavLink>
            {user ? (
              <>
                <NavLink
                  to={dashboardPath}
                  className={({ isActive }) =>
                    `flex h-11 items-center rounded px-3 text-sm font-medium ${
                      isActive ? 'bg-[#F1F3F2] text-[#161A18]' : 'text-[#4B5650]'
                    }`
                  }
                >
                  Dashboard
                </NavLink>
                <NavLink
                  to={profilePath}
                  className={({ isActive }) =>
                    `flex h-11 items-center rounded px-3 text-sm font-medium ${
                      isActive ? 'bg-[#F1F3F2] text-[#161A18]' : 'text-[#4B5650]'
                    }`
                  }
                >
                  My Profile
                </NavLink>
                <div className="mt-2 border-t border-[#ECEFED] pt-3">
                  <div className="flex items-center gap-3 px-3 pb-3">
                    <UserAvatar name={user.name} image={user.image} size="sm" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#161A18]">{user.name}</p>
                      <p className="truncate text-xs text-[#69746E]">{user.email}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex h-11 w-full items-center gap-2 rounded px-3 text-sm font-medium text-[#881337] hover:bg-[#FCECEC]"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    Logout
                  </button>
                </div>
              </>
            ) : (
              <div className="mt-2 flex flex-col gap-2 border-t border-[#ECEFED] pt-3">
                <Link
                  to="/sign-in"
                  className="flex h-11 items-center justify-center rounded border border-[#DFE4E1] text-sm font-medium text-[#161A18]"
                >
                  Sign In
                </Link>
                <Link
                  to="/sign-up"
                  className="flex h-11 items-center justify-center rounded bg-[#1C3D31] text-sm font-medium text-white"
                >
                  Sign Up
                </Link>
              </div>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
