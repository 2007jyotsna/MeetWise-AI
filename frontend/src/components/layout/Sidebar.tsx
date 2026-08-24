import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  RiBrainLine, RiDashboardLine, RiVideoAddLine, RiUploadCloud2Line,
  RiHistoryLine, RiUserLine, RiLogoutBoxLine, RiMenuFoldLine, RiMenuUnfoldLine,
} from 'react-icons/ri';
import { useAuthStore } from '../../store/authStore';
import { useUIStore } from '../../store/uiStore';
import { getInitials, getAvatarColor } from '../../utils/helpers';
import { cn } from '../../utils/helpers';

const navItems = [
  { label: 'Dashboard', icon: RiDashboardLine, href: '/dashboard' },
  { label: 'New Meeting', icon: RiVideoAddLine, href: '/create-meeting' },
  { label: 'Upload Recording', icon: RiUploadCloud2Line, href: '/upload' },
  { label: 'Meeting History', icon: RiHistoryLine, href: '/history' },
  { label: 'Profile', icon: RiUserLine, href: '/profile' },
];

export default function Sidebar() {
  const { user, logout } = useAuthStore();
  const { sidebarOpen, toggleSidebar } = useUIStore();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <>
      {/* Overlay for mobile */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={toggleSidebar}
            className="fixed inset-0 bg-black/50 z-30 lg:hidden"
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <motion.aside
        animate={{ width: sidebarOpen ? 240 : 72 }}
        transition={{ duration: 0.25, ease: 'easeInOut' }}
        className="fixed left-0 top-0 h-full z-40 glass border-r border-white/5 flex flex-col"
        style={{ overflow: 'hidden' }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 h-16 border-b border-white/5 min-w-0">
          <AnimatePresence>
            {sidebarOpen && (
              <motion.div
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.2 }}
                className="flex items-center gap-2 min-w-0"
              >
                <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center flex-shrink-0">
                  <RiBrainLine className="text-white text-base" />
                </div>
                <span className="gradient-text font-bold text-base whitespace-nowrap">MeetWise AI</span>
              </motion.div>
            )}
          </AnimatePresence>
          {!sidebarOpen && (
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center mx-auto">
              <RiBrainLine className="text-white text-base" />
            </div>
          )}
          {sidebarOpen && (
            <button onClick={toggleSidebar} className="text-gray-400 hover:text-white p-1.5 rounded-lg hover:bg-white/5 transition-all flex-shrink-0">
              <RiMenuFoldLine className="text-lg" />
            </button>
          )}
        </div>

        {/* Toggle when collapsed */}
        {!sidebarOpen && (
          <button onClick={toggleSidebar} className="mx-auto mt-3 text-gray-400 hover:text-white p-2 rounded-lg hover:bg-white/5 transition-all">
            <RiMenuUnfoldLine className="text-lg" />
          </button>
        )}

        {/* Nav Items */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto overflow-x-hidden">
          {navItems.map((item) => {
            const isActive = location.pathname === item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                to={item.href}
                className={cn(
                  'flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 group relative',
                  isActive
                    ? 'bg-gradient-to-r from-indigo-500/20 to-purple-500/10 text-white border border-indigo-500/30'
                    : 'text-gray-400 hover:text-white hover:bg-white/5'
                )}
                title={!sidebarOpen ? item.label : undefined}
              >
                <Icon className={cn('text-xl flex-shrink-0', isActive ? 'text-indigo-400' : 'group-hover:text-indigo-400')} />
                <AnimatePresence>
                  {sidebarOpen && (
                    <motion.span
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -8 }}
                      transition={{ duration: 0.15 }}
                      className="text-sm font-medium whitespace-nowrap"
                    >
                      {item.label}
                    </motion.span>
                  )}
                </AnimatePresence>
                {isActive && (
                  <div className="absolute right-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-indigo-500 rounded-l-full" />
                )}
              </Link>
            );
          })}
        </nav>

        {/* User Profile */}
        <div className="p-3 border-t border-white/5">
          {user && (
            <div className={cn('flex items-center gap-3 px-2 py-2 rounded-xl', sidebarOpen ? '' : 'justify-center')}>
              <div className={cn('w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0', getAvatarColor(user.name))}>
                {getInitials(user.name)}
              </div>
              <AnimatePresence>
                {sidebarOpen && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="flex-1 min-w-0"
                  >
                    <p className="text-white text-xs font-semibold truncate">{user.name}</p>
                    <p className="text-gray-400 text-xs truncate">{user.email}</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
          <button
            onClick={handleLogout}
            className={cn(
              'w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-red-400 hover:text-red-300 hover:bg-red-400/10 transition-all mt-1',
              !sidebarOpen && 'justify-center'
            )}
            title={!sidebarOpen ? 'Logout' : undefined}
          >
            <RiLogoutBoxLine className="text-xl flex-shrink-0" />
            <AnimatePresence>
              {sidebarOpen && (
                <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-sm font-medium whitespace-nowrap">
                  Logout
                </motion.span>
              )}
            </AnimatePresence>
          </button>
        </div>
      </motion.aside>
    </>
  );
}
