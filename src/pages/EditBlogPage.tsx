import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { BlogEditorForm, type BlogEditorValues } from '../components/BlogEditorForm';
import { ConfirmModal } from '../components/ConfirmModal';
import { getApiError, postsApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import type { Post } from '../types/blog';

export function EditBlogPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [post, setPost] = useState<Post | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!id) return;
      setLoading(true);
      setError(null);
      try {
        const { post: loaded } = await postsApi.get(id, true);
        if (!active) return;
        if (user && loaded.authorId !== user.id && user.role !== 'admin') {
          setError('You do not have permission to edit this article.');
          return;
        }
        setPost(loaded);
      } catch (err) {
        if (active) setError(getApiError(err, 'Article not found.'));
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [id, user]);

  async function handleSubmit(values: BlogEditorValues) {
    if (!post) return;
    setSubmitting(true);
    setError(null);
    try {
      const { post: updated } = await postsApi.update(post.id, values);
      if (updated.status === 'published') {
        navigate(`/post/${updated.slug}`);
      } else {
        navigate('/dashboard');
      }
    } catch (err) {
      setError(getApiError(err, 'Unable to update article.'));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete() {
    if (!post) return;
    setDeleting(true);
    try {
      await postsApi.remove(post.id);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(getApiError(err, 'Could not delete article.'));
      setConfirmDelete(false);
    } finally {
      setDeleting(false);
    }
  }

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-20 text-center text-sm text-[#6B6A66]">
        Loading editor...
      </div>
    );
  }

  if (!post) {
    return (
      <div className="max-w-xl mx-auto px-4 sm:px-6 py-20 text-center">
        <h1 className="font-serif text-2xl font-medium text-[#0F0F0E]">Cannot edit article</h1>
        <p className="mt-2 text-sm text-[#6B6A66]">{error || 'Article not found.'}</p>
        <Link
          to="/dashboard"
          className="mt-5 inline-flex px-4 py-2 text-sm font-medium text-white bg-[#1E3A8A] rounded-lg"
        >
          Return to Dashboard
        </Link>
      </div>
    );
  }

  return (
    <>
      <BlogEditorForm
        mode="edit"
        initialValues={{
          title: post.title,
          subtitle: post.subtitle,
          content: post.content,
          coverImage: post.coverImage,
          category: post.category,
          tags: post.tags,
          status: post.status,
        }}
        submitting={submitting}
        error={error}
        onSubmit={handleSubmit}
        onDelete={() => setConfirmDelete(true)}
      />

      <ConfirmModal
        open={confirmDelete}
        title="Delete article permanently?"
        description={`“${post.title}” and its comments will be permanently removed.`}
        confirmLabel="Delete article"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(false)}
      />
    </>
  );
}
