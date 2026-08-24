import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { RiMenuLine, RiCloseLine, RiBrainLine, RiLogoutBoxLine, RiSettings3Line } from 'react-icons/ri';
import { useAuthStore } from '../../store/authStore';
import { getInitials, getAvatarColor } from '../../utils/helpers';

const navLinks = [
  { label: 'Home', href: '/' },
  { label: 'Features', href: '/#features' },
  { label: 'About', href: '/#about' },
  { label: 'Contact', href: '/#contact' },
];

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const { isAuthenticated, user, logout } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();
  const isHome = location.pathname === '/';

  const handleLogout = () => {
    logout();
    navigate('/');
    setProfileOpen(false);
  };

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 glass border-b border-white/5">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 group">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg group-hover:shadow-indigo-500/30 transition-all duration-300">
              <RiBrainLine className="text-white text-xl" />
            </div>
            <span className="text-white font-bold text-xl gradient-text">MeetWise AI</span>
          </Link>

          {/* Desktop Nav */}
          {isHome && (
            <div className="hidden md:flex items-center gap-6">
              {navLinks.map((link) => (
                <a
                  key={link.label}
                  href={link.href}
                  className="text-gray-400 hover:text-white text-sm font-medium transition-colors duration-200"
                >
                  {link.label}
                </a>
              ))}
            </div>
          )}

          {/* Right Side */}
          <div className="flex items-center gap-3">
            {isAuthenticated && user ? (
              <div className="relative">
                <button
                  onClick={() => setProfileOpen(!profileOpen)}
                  className="flex items-center gap-2 rounded-xl px-3 py-2 hover:bg-white/5 transition-all duration-200"
                >
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold ${getAvatarColor(user.name)}`}>
                    {getInitials(user.name)}
                  </div>
                  <span className="text-white text-sm font-medium hidden sm:block">{user.name.split(' ')[0]}</span>
                </button>
                <AnimatePresence>
                  {profileOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 8, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 8, scale: 0.95 }}
                      transition={{ duration: 0.15 }}
                      className="absolute right-0 mt-2 w-52 glass rounded-2xl border border-white/10 overflow-hidden shadow-xl"
                    >
                      <div className="p-3 border-b border-white/10">
                        <p className="text-white font-semibold text-sm">{user.name}</p>
                        <p className="text-gray-400 text-xs mt-0.5">{user.email}</p>
                      </div>
                      <div className="p-1">
                        <button onClick={() => { navigate('/dashboard'); setProfileOpen(false); }} className="w-full flex items-center gap-3 px-3 py-2.5 text-gray-300 hover:text-white hover:bg-white/5 rounded-xl transition-all text-sm">
                          <RiBrainLine className="text-indigo-400" /> Dashboard
                        </button>
                        <button onClick={() => { navigate('/profile'); setProfileOpen(false); }} className="w-full flex items-center gap-3 px-3 py-2.5 text-gray-300 hover:text-white hover:bg-white/5 rounded-xl transition-all text-sm">
                          <RiSettings3Line className="text-purple-400" /> Profile Settings
                        </button>
                        <button onClick={handleLogout} className="w-full flex items-center gap-3 px-3 py-2.5 text-red-400 hover:text-red-300 hover:bg-red-400/10 rounded-xl transition-all text-sm">
                          <RiLogoutBoxLine /> Logout
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <>
                <Link to="/login" className="hidden sm:block text-gray-300 hover:text-white text-sm font-medium transition-colors">
                  Login
                </Link>
                <Link
                  to="/register"
                  className="btn-gradient text-white text-sm font-semibold px-5 py-2 rounded-xl"
                >
                  Get Started
                </Link>
              </>
            )}

            {/* Mobile menu toggle (home only) */}
            {isHome && (
              <button
                onClick={() => setMenuOpen(!menuOpen)}
                className="md:hidden text-gray-300 hover:text-white p-2"
              >
                {menuOpen ? <RiCloseLine className="text-xl" /> : <RiMenuLine className="text-xl" />}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      <AnimatePresence>
        {menuOpen && isHome && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden border-t border-white/10 bg-dark-bg/95"
          >
            <div className="px-4 py-4 space-y-2">
              {navLinks.map((link) => (
                <a
                  key={link.label}
                  href={link.href}
                  onClick={() => setMenuOpen(false)}
                  className="block text-gray-300 hover:text-white py-2 text-sm font-medium transition-colors"
                >
                  {link.label}
                </a>
              ))}
              {!isAuthenticated && (
                <Link to="/login" onClick={() => setMenuOpen(false)} className="block text-gray-300 hover:text-white py-2 text-sm font-medium">
                  Login
                </Link>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}
