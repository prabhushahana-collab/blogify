import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BlogEditorForm, type BlogEditorValues } from '../components/BlogEditorForm';
import { getApiError, postsApi, usersApi } from '../services/api';
import { useAuth } from '../context/AuthContext';

export function CreateBlogPage() {
  const { user, setUserDirect } = useAuth();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [upgrading, setUpgrading] = useState(false);

  if (user && user.role === 'reader') {
    return (
      <div className="max-w-xl mx-auto px-4 sm:px-6 py-20 text-center">
        <p className="text-xs font-medium uppercase tracking-widest text-[#6B6A66]">
          Author Privileges Required
        </p>
        <h1 className="mt-2 font-serif text-3xl font-medium text-[#0F0F0E]">
          Become an Author on Blogify
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[#6B6A66]">
          Your account currently has Reader privileges. Upgrade to an Author profile to draft and
          publish your own articles.
        </p>
        {error && <p className="mt-4 text-xs text-[#991B1B]">{error}</p>}
        <div className="mt-6 flex items-center justify-center gap-3">
          <button
            type="button"
            disabled={upgrading}
            onClick={async () => {
              setUpgrading(true);
              setError(null);
              try {
                const { user: updated } = await usersApi.updateProfile({ role: 'author' });
                setUserDirect(updated);
              } catch (err) {
                setError(getApiError(err, 'Could not upgrade account.'));
              } finally {
                setUpgrading(false);
              }
            }}
            className="px-5 py-2.5 text-sm font-medium text-white bg-[#1E3A8A] hover:bg-[#172E6E] rounded-lg transition-colors"
          >
            {upgrading ? 'Upgrading...' : 'Enable Author Mode'}
          </button>
          <Link
            to="/dashboard"
            className="px-4 py-2.5 text-sm font-medium text-[#0F0F0E] border border-[#E5E5E3] rounded-lg"
          >
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  async function handleSubmit(values: BlogEditorValues) {
    setSubmitting(true);
    setError(null);
    try {
      const { post } = await postsApi.create(values);
      if (post.status === 'published') {
        navigate(`/post/${post.slug}`);
      } else {
        navigate('/dashboard');
      }
    } catch (err) {
      setError(getApiError(err, 'Failed to save article. Please check your inputs.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <BlogEditorForm
      mode="create"
      submitting={submitting}
      error={error}
      onSubmit={handleSubmit}
    />
  );
}
