import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Shield } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getApiError } from '../services/api';

export function LoginPage() {
  const { login, hasAdmin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from || '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await login(email.trim(), password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(getApiError(err, 'Unable to sign in. Check your email and password.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-20">
      <div className="max-w-md mx-auto">
        <p className="text-xs font-medium uppercase tracking-widest text-[#6B6A66]">Account Access</p>
        <h1 className="mt-2 font-serif text-3xl sm:text-4xl font-medium text-[#0F0F0E]">
          Welcome back to Blogify
        </h1>
        <p className="mt-2.5 text-sm text-[#6B6A66]">
          Sign in to write articles, manage drafts, and join reader discussions.
        </p>

        <form onSubmit={handleSubmit} className="mt-8 space-y-5">
          {error && (
            <div
              role="alert"
              className="p-3.5 text-sm text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-lg"
            >
              {error}
            </div>
          )}

          <div>
            <label htmlFor="login-email" className="block text-sm font-medium text-[#0F0F0E] mb-1.5">
              Email address
            </label>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E5E5E3] rounded-lg text-[#0F0F0E] focus:outline-none focus:border-[#1E3A8A] focus:ring-2 focus:ring-[#1E3A8A]/15"
            />
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="block text-sm font-medium text-[#0F0F0E] mb-1.5"
            >
              Password
            </label>
            <input
              id="login-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E5E5E3] rounded-lg text-[#0F0F0E] focus:outline-none focus:border-[#1E3A8A] focus:ring-2 focus:ring-[#1E3A8A]/15"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 text-sm font-medium text-white bg-[#1E3A8A] hover:bg-[#172E6E] rounded-lg transition-colors disabled:opacity-60"
          >
            {submitting ? 'Signing in...' : 'Sign in'}
          </button>
        </form>

        <p className="mt-6 text-sm text-[#6B6A66] text-center">
          New to Blogify?{' '}
          <Link to="/register" className="font-medium text-[#1E3A8A] hover:underline underline-offset-4">
            Create an account
          </Link>
        </p>

        {!hasAdmin && (
          <div className="mt-8 p-5 bg-[#F8F8F7] border border-[#E5E5E3] rounded-xl">
            <div className="flex items-start gap-3">
              <Shield className="w-5 h-5 text-[#1E3A8A] shrink-0 mt-0.5" />
              <div>
                <h2 className="text-sm font-semibold text-[#0F0F0E]">
                  First-time platform administrator setup
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[#6B6A66]">
                  No administrator account has been claimed yet. Configure the initial admin account
                  to access platform analytics and moderation.
                </p>
                <Link
                  to="/admin"
                  className="mt-3 inline-block text-xs font-semibold text-[#1E3A8A] hover:underline underline-offset-4"
                >
                  Claim admin access
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
