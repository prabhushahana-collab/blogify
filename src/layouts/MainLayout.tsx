import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { ChevronDown, LogOut, Menu, PenSquare, Shield, User as UserIcon, LayoutDashboard, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Avatar } from '../components/Avatar';
import { BLOG_CATEGORIES } from '../types/blog';

export function MainLayout({ children }: { children: React.ReactNode }) {
  const { user, logout, hasAdmin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMenuOpen(false);
    setMobileOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  async function handleLogout() {
    await logout();
    navigate('/');
  }

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `text-sm font-medium whitespace-nowrap shrink-0 transition-colors underline-offset-8 ${
      isActive
        ? 'text-[#0F0F0E] underline decoration-[#1E3A8A] decoration-2'
        : 'text-[#6B6A66] hover:text-[#0F0F0E] hover:underline decoration-[#E5E5E3]'
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#0F0F0E]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-[#E5E5E3]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element brand wordmark */}
          <Link
            to="/"
            className="font-serif text-2xl font-semibold tracking-tight text-[#0F0F0E] whitespace-nowrap shrink-0"
          >
            Blogify
          </Link>

          {/* Zone 2: 4–5 single-line navigation links */}
          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-7">
            <NavLink to="/" end className={navLinkClass}>
              Home
            </NavLink>
            <NavLink to="/explore" className={navLinkClass}>
              Explore
            </NavLink>
            <NavLink to="/categories" className={navLinkClass}>
              Categories
            </NavLink>
            {user ? (
              <NavLink to="/dashboard" className={navLinkClass}>
                Dashboard
              </NavLink>
            ) : (
              <NavLink to="/search" className={navLinkClass}>
                Search
              </NavLink>
            )}
            {(user?.role === 'admin' || !hasAdmin) && (
              <NavLink to="/admin" className={navLinkClass}>
                Admin
              </NavLink>
            )}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center gap-3 shrink-0">
            {user ? (
              <div className="relative" ref={menuRef}>
                <button
                  type="button"
                  onClick={() => setMenuOpen((prev) => !prev)}
                  className="hidden md:flex items-center gap-2.5 pl-1.5 pr-3 py-1.5 rounded-lg border border-[#E5E5E3] hover:border-[#0F0F0E]/30 transition-colors whitespace-nowrap shrink-0"
                  aria-expanded={menuOpen}
                  aria-haspopup="menu"
                >
                  <Avatar name={user.username} src={user.profileImage} size="sm" />
                  <span className="text-sm font-medium text-[#0F0F0E] max-w-[120px] truncate">
                    {user.username}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-[#6B6A66]" />
                </button>

                {menuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 mt-2 w-56 bg-white border border-[#E5E5E3] rounded-xl shadow-lg py-1.5 z-50"
                  >
                    <div className="px-4 py-2.5 border-b border-[#E5E5E3]">
                      <p className="text-sm font-semibold text-[#0F0F0E] truncate">{user.username}</p>
                      <p className="text-xs text-[#6B6A66] capitalize">{user.role}</p>
                    </div>
                    {(user.role === 'author' || user.role === 'admin') && (
                      <Link
                        to="/create"
                        role="menuitem"
                        className="flex items-center gap-2.5 px-4 py-2 text-sm text-[#292826] hover:bg-[#F8F8F7] transition-colors"
                      >
                        <PenSquare className="w-4 h-4 text-[#1E3A8A]" />
                        Write Article
                      </Link>
                    )}
                    <Link
                      to="/dashboard"
                      role="menuitem"
                      className="flex items-center gap-2.5 px-4 py-2 text-sm text-[#292826] hover:bg-[#F8F8F7] transition-colors"
                    >
                      <LayoutDashboard className="w-4 h-4 text-[#6B6A66]" />
                      Dashboard
                    </Link>
                    <Link
                      to={`/author/${user.id}`}
                      role="menuitem"
                      className="flex items-center gap-2.5 px-4 py-2 text-sm text-[#292826] hover:bg-[#F8F8F7] transition-colors"
                    >
                      <UserIcon className="w-4 h-4 text-[#6B6A66]" />
                      Public Profile
                    </Link>
                    {user.role === 'admin' && (
                      <Link
                        to="/admin"
                        role="menuitem"
                        className="flex items-center gap-2.5 px-4 py-2 text-sm text-[#292826] hover:bg-[#F8F8F7] transition-colors"
                      >
                        <Shield className="w-4 h-4 text-[#6B6A66]" />
                        Admin Console
                      </Link>
                    )}
                    <div className="my-1 border-t border-[#E5E5E3]" />
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-[#991B1B] hover:bg-[#F8F8F7] transition-colors text-left"
                    >
                      <LogOut className="w-4 h-4" />
                      Sign out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link
                to="/login"
                className="hidden md:inline-flex items-center justify-center px-4 py-2 text-sm font-medium text-white bg-[#1E3A8A] hover:bg-[#172E6E] rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                Sign in
              </Link>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="md:hidden p-2.5 text-[#0F0F0E] rounded-lg hover:bg-[#F8F8F7] transition-colors"
              aria-label="Toggle navigation menu"
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile drawer */}
        {mobileOpen && (
          <div className="md:hidden border-t border-[#E5E5E3] bg-white px-4 py-4 space-y-1">
            <Link to="/" className="block py-2.5 px-2 text-sm font-medium text-[#0F0F0E]">
              Home
            </Link>
            <Link to="/explore" className="block py-2.5 px-2 text-sm font-medium text-[#0F0F0E]">
              Explore
            </Link>
            <Link to="/categories" className="block py-2.5 px-2 text-sm font-medium text-[#0F0F0E]">
              Categories
            </Link>
            <Link to="/search" className="block py-2.5 px-2 text-sm font-medium text-[#0F0F0E]">
              Search
            </Link>
            {user ? (
              <>
                <div className="my-2 border-t border-[#E5E5E3]" />
                {(user.role === 'author' || user.role === 'admin') && (
                  <Link
                    to="/create"
                    className="block py-2.5 px-2 text-sm font-semibold text-[#1E3A8A]"
                  >
                    Write Article
                  </Link>
                )}
                <Link
                  to="/dashboard"
                  className="block py-2.5 px-2 text-sm font-medium text-[#0F0F0E]"
                >
                  Dashboard
                </Link>
                <Link
                  to={`/author/${user.id}`}
                  className="block py-2.5 px-2 text-sm font-medium text-[#0F0F0E]"
                >
                  Public Profile
                </Link>
                {user.role === 'admin' && (
                  <Link
                    to="/admin"
                    className="block py-2.5 px-2 text-sm font-medium text-[#0F0F0E]"
                  >
                    Admin Console
                  </Link>
                )}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full text-left py-2.5 px-2 text-sm font-medium text-[#991B1B]"
                >
                  Sign out
                </button>
              </>
            ) : (
              <div className="pt-3 mt-2 border-t border-[#E5E5E3] flex flex-col gap-2">
                {!hasAdmin && (
                  <Link
                    to="/admin"
                    className="block py-2 px-2 text-sm font-medium text-[#6B6A66]"
                  >
                    Admin Setup
                  </Link>
                )}
                <Link
                  to="/login"
                  className="w-full text-center py-2.5 px-4 text-sm font-medium text-white bg-[#1E3A8A] rounded-lg"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className="w-full text-center py-2.5 px-4 text-sm font-medium text-[#0F0F0E] border border-[#E5E5E3] rounded-lg"
                >
                  Create account
                </Link>
              </div>
            )}
          </div>
        )}
      </header>

      {/* Main viewport */}
      <main className="flex-1">{children}</main>

      {/* Clean Editorial Footer */}
      <footer className="border-t border-[#E5E5E3] bg-[#F8F8F7] mt-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-10 border-b border-[#E5E5E3]">
            <div className="md:col-span-5">
              <Link to="/" className="font-serif text-2xl font-semibold text-[#0F0F0E]">
                Blogify
              </Link>
              <p className="mt-3 text-sm leading-relaxed text-[#6B6A66] max-w-sm">
                Share Your Stories, Inspire the World. An independent editorial publishing platform
                built for thoughtful essays, technical craft, and lasting reader conversations.
              </p>
            </div>
            <div className="md:col-span-3">
              <h4 className="text-xs font-semibold uppercase tracking-widest text-[#6B6A66] mb-3">
                Publication
              </h4>
              <ul className="space-y-2 text-sm text-[#292826]">
                <li>
                  <Link to="/explore" className="hover:text-[#1E3A8A] transition-colors">
                    Explore Archive
                  </Link>
                </li>
                <li>
                  <Link to="/categories" className="hover:text-[#1E3A8A] transition-colors">
                    Categories
                  </Link>
                </li>
                <li>
                  <Link to="/search" className="hover:text-[#1E3A8A] transition-colors">
                    Search Stories
                  </Link>
                </li>
                <li>
                  <Link to={user ? '/create' : '/register'} className="hover:text-[#1E3A8A] transition-colors">
                    Start Writing
                  </Link>
                </li>
              </ul>
            </div>
            <div className="md:col-span-4">
              <h4 className="text-xs font-semibold uppercase tracking-widest text-[#6B6A66] mb-3">
                Topics
              </h4>
              <div className="grid grid-cols-2 gap-y-2 gap-x-4 text-sm text-[#292826]">
                {BLOG_CATEGORIES.map((cat) => (
                  <Link
                    key={cat}
                    to={`/explore?category=${encodeURIComponent(cat)}`}
                    className="hover:text-[#1E3A8A] transition-colors truncate"
                  >
                    {cat}
                  </Link>
                ))}
              </div>
            </div>
          </div>
          <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#6B6A66]">
            <p>© {new Date().getFullYear()} Blogify Editorial Platform. All rights reserved.</p>
            <div className="flex items-center gap-6">
              <Link to="/login" className="hover:text-[#0F0F0E] transition-colors">
                Sign in
              </Link>
              <Link to="/register" className="hover:text-[#0F0F0E] transition-colors">
                Register
              </Link>
              <Link to="/dashboard" className="hover:text-[#0F0F0E] transition-colors">
                Dashboard
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
