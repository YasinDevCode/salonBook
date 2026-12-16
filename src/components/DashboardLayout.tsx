import { useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarDays,
  CreditCard,
  LayoutDashboard,
  LogOut,
  Menu,
  PlusCircle,
  Scissors,
  User,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { UserAvatar } from './UserAvatar';

interface NavItem {
  to: string;
  label: string;
  icon: ReactNode;
  end?: boolean;
}

const CUSTOMER_NAV: NavItem[] = [
  {
    to: '/dashboard/customer',
    label: 'Overview',
    icon: <LayoutDashboard className="h-4 w-4" aria-hidden="true" />,
    end: true,
  },
  {
    to: '/dashboard/customer/appointments',
    label: 'My Appointments',
    icon: <CalendarDays className="h-4 w-4" aria-hidden="true" />,
  },
  {
    to: '/dashboard/customer/profile',
    label: 'My Profile',
    icon: <User className="h-4 w-4" aria-hidden="true" />,
  },
];

const ADMIN_NAV: NavItem[] = [
  {
    to: '/dashboard/admin',
    label: 'Overview',
    icon: <LayoutDashboard className="h-4 w-4" aria-hidden="true" />,
    end: true,
  },
  {
    to: '/dashboard/admin/services',
    label: 'Manage Services',
    icon: <Scissors className="h-4 w-4" aria-hidden="true" />,
    end: true,
  },
  {
    to: '/dashboard/admin/services/new',
    label: 'Add Service',
    icon: <PlusCircle className="h-4 w-4" aria-hidden="true" />,
  },
  {
    to: '/dashboard/admin/appointments',
    label: 'Manage Appointments',
    icon: <CalendarDays className="h-4 w-4" aria-hidden="true" />,
  },
  {
    to: '/dashboard/admin/users',
    label: 'Manage Users',
    icon: <Users className="h-4 w-4" aria-hidden="true" />,
  },
  {
    to: '/dashboard/admin/transactions',
    label: 'Transactions',
    icon: <CreditCard className="h-4 w-4" aria-hidden="true" />,
  },
  {
    to: '/dashboard/admin/profile',
    label: 'My Profile',
    icon: <User className="h-4 w-4" aria-hidden="true" />,
  },
];

function getBreadcrumbLabel(pathname: string, role: 'admin' | 'customer'): string {
  if (pathname === `/dashboard/${role}`) return 'Overview';
  if (pathname.endsWith('/profile')) return 'My Profile';
  if (pathname.endsWith('/appointments')) {
    return role === 'admin' ? 'Manage Appointments' : 'My Appointments';
  }
  if (pathname.endsWith('/services')) return 'Manage Services';
  if (pathname.endsWith('/services/new')) return 'Add Service';
  if (pathname.includes('/services/') && pathname.endsWith('/edit')) return 'Update Service';
  if (pathname.endsWith('/users')) return 'Manage Users';
  if (pathname.endsWith('/transactions')) return 'Transactions';
  return 'Dashboard';
}

export function DashboardLayout() {
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  if (!user) return null;

  const isAdmin = user.role === 'admin';
  const navItems = isAdmin ? ADMIN_NAV : CUSTOMER_NAV;
  const workspaceTitle = isAdmin ? 'Admin Console' : 'Customer Portal';
  const currentSection = getBreadcrumbLabel(location.pathname, user.role);

  const handleLogout = async () => {
    await logout();
    toast.success('You have been signed out.');
    navigate('/');
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white">
      <div className="flex h-16 items-center justify-between border-b border-[#DFE4E1] px-5">
        <Link
          to="/"
          className="font-display text-2xl font-semibold tracking-tight text-[#161A18]"
        >
          SalonBook
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close sidebar"
          className="flex h-9 w-9 items-center justify-center rounded text-[#69746E] hover:bg-[#F1F3F2] lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="px-5 pt-5 pb-2">
        <p className="text-xs font-medium text-[#69746E]">{workspaceTitle}</p>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-2" aria-label="Dashboard navigation">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-[#1C3D31] text-white'
                  : 'text-[#4B5650] hover:bg-[#F1F3F2] hover:text-[#161A18]'
              }`
            }
          >
            {item.icon}
            <span className="truncate">{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-[#DFE4E1] p-4">
        <div className="flex items-center gap-3">
          <UserAvatar name={user.name} image={user.image} size="md" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-[#161A18]">{user.name}</p>
            <p className="truncate text-xs capitalize text-[#69746E]">{user.role}</p>
          </div>
        </div>
        <div className="mt-4 flex flex-col gap-1.5">
          <Link
            to="/services"
            className="flex items-center gap-2 rounded px-2.5 py-2 text-xs font-medium text-[#4B5650] transition-colors hover:bg-[#F1F3F2] hover:text-[#161A18]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Storefront
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-2 rounded px-2.5 py-2 text-left text-xs font-medium text-[#881337] transition-colors hover:bg-[#FCECEC]"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            Logout
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#FAFBFB] text-[#161A18]">
      {/* Desktop fixed sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-[#DFE4E1] bg-white lg:fixed lg:inset-y-0 lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile drawer sidebar */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Dashboard navigation drawer"
        >
          <div
            className="fixed inset-0 bg-[#161A18]/45"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] border-r border-[#DFE4E1] bg-white">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main viewport */}
      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[#DFE4E1] bg-white/95 px-4 backdrop-blur-sm sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open sidebar"
              className="flex h-10 w-10 items-center justify-center rounded text-[#161A18] hover:bg-[#F1F3F2] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex min-w-0 items-center gap-2 text-sm">
              <span className="hidden text-[#69746E] sm:inline">{workspaceTitle}</span>
              <span className="hidden text-[#BFC9C3] sm:inline" aria-hidden="true">
                /
              </span>
              <span className="truncate font-semibold text-[#161A18]">{currentSection}</span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            {isAdmin ? (
              <Link
                to="/dashboard/admin/services/new"
                className="whitespace-nowrap rounded bg-[#1C3D31] px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-[#142D24]"
              >
                Add Service
              </Link>
            ) : (
              <Link
                to="/services"
                className="whitespace-nowrap rounded bg-[#1C3D31] px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-[#142D24]"
              >
                Book Service
              </Link>
            )}
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1160px] flex-1 px-4 py-7 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
