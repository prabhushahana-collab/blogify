import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getApiError } from '../services/api';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState<'author' | 'reader'>('author');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await register({
        username: username.trim(),
        email: email.trim(),
        password,
        role,
      });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(getApiError(err, 'Registration failed. Please check your details.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-20">
      <div className="max-w-md mx-auto">
        <p className="text-xs font-medium uppercase tracking-widest text-[#6B6A66]">Membership</p>
        <h1 className="mt-2 font-serif text-3xl sm:text-4xl font-medium text-[#0F0F0E]">
          Create your Blogify account
        </h1>
        <p className="mt-2.5 text-sm text-[#6B6A66]">
          Join as an Author to write and publish essays, or as a Reader to participate in
          discussions.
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

          {/* Account Role Segmented Selector */}
          <div>
            <span className="block text-sm font-medium text-[#0F0F0E] mb-1.5">Account role</span>
            <div className="grid grid-cols-2 gap-1 p-1 bg-[#F8F8F7] border border-[#E5E5E3] rounded-lg">
              <button
                type="button"
                onClick={() => setRole('author')}
                className={`py-2 px-3 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                  role === 'author'
                    ? 'bg-white text-[#0F0F0E] shadow-xs'
                    : 'text-[#6B6A66] hover:text-[#0F0F0E]'
                }`}
              >
                Author (Write &amp; Comment)
              </button>
              <button
                type="button"
                onClick={() => setRole('reader')}
                className={`py-2 px-3 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                  role === 'reader'
                    ? 'bg-white text-[#0F0F0E] shadow-xs'
                    : 'text-[#6B6A66] hover:text-[#0F0F0E]'
                }`}
              >
                Reader (Comment)
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="reg-username" className="block text-sm font-medium text-[#0F0F0E] mb-1.5">
              Display name
            </label>
            <input
              id="reg-username"
              type="text"
              required
              minLength={2}
              maxLength={40}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Elena Rostova"
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E5E5E3] rounded-lg text-[#0F0F0E] focus:outline-none focus:border-[#1E3A8A] focus:ring-2 focus:ring-[#1E3A8A]/15"
            />
          </div>

          <div>
            <label htmlFor="reg-email" className="block text-sm font-medium text-[#0F0F0E] mb-1.5">
              Email address
            </label>
            <input
              id="reg-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="elena@example.com"
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E5E5E3] rounded-lg text-[#0F0F0E] focus:outline-none focus:border-[#1E3A8A] focus:ring-2 focus:ring-[#1E3A8A]/15"
            />
          </div>

          <div>
            <label htmlFor="reg-password" className="block text-sm font-medium text-[#0F0F0E] mb-1.5">
              Password
            </label>
            <input
              id="reg-password"
              type="password"
              required
              minLength={6}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E5E5E3] rounded-lg text-[#0F0F0E] focus:outline-none focus:border-[#1E3A8A] focus:ring-2 focus:ring-[#1E3A8A]/15"
            />
          </div>

          <div>
            <label
              htmlFor="reg-confirm-password"
              className="block text-sm font-medium text-[#0F0F0E] mb-1.5"
            >
              Confirm password
            </label>
            <input
              id="reg-confirm-password"
              type="password"
              required
              minLength={6}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Repeat your password"
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E5E5E3] rounded-lg text-[#0F0F0E] focus:outline-none focus:border-[#1E3A8A] focus:ring-2 focus:ring-[#1E3A8A]/15"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 text-sm font-medium text-white bg-[#1E3A8A] hover:bg-[#172E6E] rounded-lg transition-colors disabled:opacity-60"
          >
            {submitting ? 'Creating account...' : 'Create account'}
          </button>
        </form>

        <p className="mt-6 text-sm text-[#6B6A66] text-center">
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-[#1E3A8A] hover:underline underline-offset-4">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
