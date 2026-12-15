import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Shield, Star, Trash2 } from 'lucide-react';
import { adminApi, getApiError, postsApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  formatDate,
  type AdminStats,
  type CommentItem,
  type Post,
  type User,
  type UserRole,
} from '../types/blog';
import { ConfirmModal } from '../components/ConfirmModal';

export function AdminDashboardPage() {
  const { user, hasAdmin, setupAdmin, loading: authLoading } = useAuth();

  // First-run Admin Claim form state
  const [claimUsername, setClaimUsername] = useState('Managing Editor');
  const [claimEmail, setClaimEmail] = useState('');
  const [claimPassword, setClaimPassword] = useState('');
  const [claiming, setClaiming] = useState(false);
  const [claimError, setClaimError] = useState<string | null>(null);

  // Admin Console state
  const [tab, setTab] = useState<'users' | 'posts' | 'comments'>('posts');
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [confirmState, setConfirmState] = useState<{
    type: 'user' | 'post' | 'comment';
    id: string;
    label: string;
  } | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function loadAdminData() {
    setLoading(true);
    setError(null);
    try {
      const [statsRes, usersRes, postsRes, commentsRes] = await Promise.all([
        adminApi.stats(),
        adminApi.users(),
        adminApi.posts(),
        adminApi.comments(),
      ]);
      setStats(statsRes.stats);
      setUsers(usersRes.users);
      setPosts(postsRes.posts);
      setComments(commentsRes.comments);
    } catch (err) {
      setError(getApiError(err, 'Failed to load administrator statistics.'));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (user?.role === 'admin') {
      loadAdminData();
    } else {
      setLoading(false);
    }
  }, [user]);

  async function handleClaimAdmin(e: React.FormEvent) {
    e.preventDefault();
    setClaiming(true);
    setClaimError(null);
    try {
      await setupAdmin({
        username: claimUsername.trim(),
        email: claimEmail.trim(),
        password: claimPassword,
      });
    } catch (err) {
      setClaimError(getApiError(err, 'Unable to initialize administrator account.'));
    } finally {
      setClaiming(false);
    }
  }

  async function handleRoleChange(userId: string, role: UserRole) {
    setError(null);
    try {
      const { user: updated } = await adminApi.updateUserRole(userId, role);
      setUsers((prev) => prev.map((u) => (u.id === userId ? updated : u)));
    } catch (err) {
      setError(getApiError(err, 'Could not update user role.'));
    }
  }

  async function handleToggleFeatured(post: Post) {
    setError(null);
    try {
      const { post: updated } = await postsApi.update(post.id, { featured: !post.featured });
      setPosts((prev) => prev.map((p) => (p.id === post.id ? updated : p)));
    } catch (err) {
      setError(getApiError(err, 'Could not update featured status.'));
    }
  }

  async function handleConfirmDelete() {
    if (!confirmState) return;
    setDeleting(true);
    setError(null);
    try {
      if (confirmState.type === 'user') {
        await adminApi.deleteUser(confirmState.id);
      } else if (confirmState.type === 'post') {
        await adminApi.deletePost(confirmState.id);
      } else {
        await adminApi.deleteComment(confirmState.id);
      }
      setConfirmState(null);
      await loadAdminData();
    } catch (err) {
      setError(getApiError(err, 'Moderation action failed.'));
      setConfirmState(null);
    } finally {
      setDeleting(false);
    }
  }

  if (authLoading) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-24 text-center text-sm text-[#6B6A66]">
        Checking administrator permissions...
      </div>
    );
  }

  // First-run Administrator Setup when no admin exists yet in the database
  if (!hasAdmin) {
    return (
      <div className="max-w-md mx-auto px-4 sm:px-6 py-16 sm:py-20">
        <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[#1E3A8A]">
          <Shield className="w-4 h-4" />
          One-Time Platform Setup
        </div>
        <h1 className="mt-2 font-serif text-3xl font-medium text-[#0F0F0E]">
          Claim Administrator Access
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-[#6B6A66]">
          No administrator account exists yet. Create the primary Blogify admin account below. Once
          claimed, this setup form locks permanently.
        </p>

        <form onSubmit={handleClaimAdmin} className="mt-7 space-y-5">
          {claimError && (
            <div
              role="alert"
              className="p-3.5 text-sm text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-lg"
            >
              {claimError}
            </div>
          )}

          <div>
            <label htmlFor="admin-name" className="block text-sm font-medium text-[#0F0F0E] mb-1.5">
              Admin Display Name
            </label>
            <input
              id="admin-name"
              type="text"
              required
              minLength={2}
              value={claimUsername}
              onChange={(e) => setClaimUsername(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-[#E5E5E3] rounded-lg focus:outline-none focus:border-[#1E3A8A]"
            />
          </div>

          <div>
            <label htmlFor="admin-email" className="block text-sm font-medium text-[#0F0F0E] mb-1.5">
              Admin Email
            </label>
            <input
              id="admin-email"
              type="email"
              required
              value={claimEmail}
              onChange={(e) => setClaimEmail(e.target.value)}
              placeholder="admin@yourdomain.com"
              className="w-full px-3.5 py-2.5 text-sm border border-[#E5E5E3] rounded-lg focus:outline-none focus:border-[#1E3A8A]"
            />
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="block text-sm font-medium text-[#0F0F0E] mb-1.5"
            >
              Admin Password
            </label>
            <input
              id="admin-password"
              type="password"
              required
              minLength={8}
              value={claimPassword}
              onChange={(e) => setClaimPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              className="w-full px-3.5 py-2.5 text-sm border border-[#E5E5E3] rounded-lg focus:outline-none focus:border-[#1E3A8A]"
            />
          </div>

          <button
            type="submit"
            disabled={claiming}
            className="w-full py-2.5 px-4 text-sm font-medium text-white bg-[#1E3A8A] hover:bg-[#172E6E] rounded-lg transition-colors disabled:opacity-60"
          >
            {claiming ? 'Initializing Admin...' : 'Create Admin Account'}
          </button>
        </form>
      </div>
    );
  }

  if (!user || user.role !== 'admin') {
    return (
      <div className="max-w-xl mx-auto px-4 sm:px-6 py-24 text-center">
        <h1 className="font-serif text-3xl font-medium text-[#0F0F0E]">
          Administrator Access Only
        </h1>
        <p className="mt-2.5 text-sm text-[#6B6A66]">
          Please sign in with an administrator account to access user management and content
          moderation tools.
        </p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <Link
            to="/login"
            className="px-5 py-2.5 text-sm font-medium text-white bg-[#1E3A8A] rounded-lg"
          >
            Sign in
          </Link>
          <Link
            to="/"
            className="px-4 py-2.5 text-sm font-medium text-[#0F0F0E] border border-[#E5E5E3] rounded-lg"
          >
            Back Home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
      <header className="pb-8 border-b border-[#E5E5E3] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-widest text-[#6B6A66]">
            Editorial Governance
          </p>
          <h1 className="mt-1.5 font-serif text-3xl sm:text-4xl font-medium text-[#0F0F0E]">
            Admin Dashboard
          </h1>
          <p className="mt-1.5 text-sm text-[#6B6A66]">
            Manage user roles, curate featured essays, and moderate community discussions.
          </p>
        </div>
        <Link
          to="/create"
          className="px-4 py-2 text-sm font-medium text-white bg-[#1E3A8A] hover:bg-[#172E6E] rounded-lg whitespace-nowrap self-start sm:self-auto"
        >
          Publish Announcement
        </Link>
      </header>

      {/* 4-Column Platform KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border-b border-[#E5E5E3] divide-y sm:divide-y-0 sm:divide-x divide-[#E5E5E3]">
        <div className="py-6 sm:pr-6">
          <p className="text-xs uppercase tracking-widest text-[#6B6A66]">Total Users</p>
          <p className="mt-2 font-serif text-3xl font-medium text-[#0F0F0E] tabular-nums">
            {stats?.totalUsers ?? 0}
          </p>
        </div>
        <div className="py-6 sm:px-6">
          <p className="text-xs uppercase tracking-widest text-[#6B6A66]">Articles</p>
          <p className="mt-2 font-serif text-3xl font-medium text-[#0F0F0E] tabular-nums">
            {stats?.totalPosts ?? 0}
          </p>
          <p className="mt-1 text-xs text-[#6B6A66] tabular-nums">
            {stats?.publishedPosts ?? 0} published · {stats?.draftPosts ?? 0} drafts
          </p>
        </div>
        <div className="py-6 sm:px-6">
          <p className="text-xs uppercase tracking-widest text-[#6B6A66]">Total Comments</p>
          <p className="mt-2 font-serif text-3xl font-medium text-[#0F0F0E] tabular-nums">
            {stats?.totalComments ?? 0}
          </p>
        </div>
        <div className="py-6 sm:pl-6">
          <p className="text-xs uppercase tracking-widest text-[#6B6A66]">Subscribers</p>
          <p className="mt-2 font-serif text-3xl font-medium text-[#0F0F0E] tabular-nums">
            {stats?.newsletterCount ?? 0}
          </p>
          <p className="mt-1 text-xs text-[#6B6A66] tabular-nums">
            {(stats?.totalViews ?? 0).toLocaleString()} total reads
          </p>
        </div>
      </div>

      {/* Console Tabs */}
      <div className="mt-8 flex items-center gap-1 p-1 bg-[#F8F8F7] border border-[#E5E5E3] rounded-lg w-fit">
        {(
          [
            { id: 'posts', label: `Moderate Articles (${posts.length})` },
            { id: 'users', label: `Manage Users (${users.length})` },
            { id: 'comments', label: `Moderate Comments (${comments.length})` },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`px-4 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap tabular-nums ${
              tab === item.id
                ? 'bg-white text-[#0F0F0E] shadow-xs'
                : 'text-[#6B6A66] hover:text-[#0F0F0E]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {error && (
        <div
          role="alert"
          className="mt-6 p-3.5 text-sm text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-lg"
        >
          {error}
        </div>
      )}

      {loading ? (
        <p className="py-14 text-sm text-[#6B6A66]">Loading platform records...</p>
      ) : (
        <>
          {/* Posts Moderation Table */}
          {tab === 'posts' && (
            <div className="mt-6 overflow-x-auto border border-[#E5E5E3] rounded-xl">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E5E5E3] bg-[#F8F8F7] text-[11px] uppercase tracking-wider text-[#6B6A66]">
                    <th className="py-3 px-4 font-semibold">Title</th>
                    <th className="py-3 px-4 font-semibold">Author</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-4 font-semibold">Featured</th>
                    <th className="py-3 px-4 font-semibold text-right">Views</th>
                    <th className="py-3 px-4 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E5E3] text-sm">
                  {posts.map((post) => (
                    <tr key={post.id} className="hover:bg-[#F8F8F7]/50">
                      <td className="py-3.5 px-4 max-w-xs">
                        <Link
                          to={`/post/${post.slug}`}
                          className="font-serif font-medium text-[#0F0F0E] hover:text-[#1E3A8A] block truncate"
                        >
                          {post.title}
                        </Link>
                        <span className="text-xs text-[#6B6A66]">{post.category}</span>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#292826] whitespace-nowrap">
                        {post.author.username}
                      </td>
                      <td className="py-3.5 px-4 text-xs whitespace-nowrap">
                        <span
                          className={`font-medium ${
                            post.status === 'published' ? 'text-[#14532D]' : 'text-[#9A3412]'
                          }`}
                        >
                          {post.status === 'published' ? 'Published' : 'Draft'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <button
                          type="button"
                          onClick={() => handleToggleFeatured(post)}
                          className={`inline-flex items-center gap-1 text-xs font-medium transition-colors ${
                            post.featured
                              ? 'text-[#1E3A8A]'
                              : 'text-[#6B6A66] hover:text-[#0F0F0E]'
                          }`}
                        >
                          <Star
                            className="w-3.5 h-3.5"
                            fill={post.featured ? 'currentColor' : 'none'}
                          />
                          {post.featured ? 'Featured' : 'Standard'}
                        </button>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#6B6A66] text-right tabular-nums">
                        {post.views.toLocaleString()}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-end gap-3">
                          <Link
                            to={`/edit/${post.id}`}
                            className="text-xs font-medium text-[#1E3A8A] hover:underline underline-offset-4"
                          >
                            Edit
                          </Link>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmState({ type: 'post', id: post.id, label: post.title })
                            }
                            className="p-1 text-[#6B6A66] hover:text-[#991B1B]"
                            aria-label="Delete article"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Users Table */}
          {tab === 'users' && (
            <div className="mt-6 overflow-x-auto border border-[#E5E5E3] rounded-xl">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E5E5E3] bg-[#F8F8F7] text-[11px] uppercase tracking-wider text-[#6B6A66]">
                    <th className="py-3 px-4 font-semibold">User</th>
                    <th className="py-3 px-4 font-semibold">Email</th>
                    <th className="py-3 px-4 font-semibold">Role</th>
                    <th className="py-3 px-4 font-semibold">Joined</th>
                    <th className="py-3 px-4 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E5E3] text-sm">
                  {users.map((u) => (
                    <tr key={u.id} className="hover:bg-[#F8F8F7]/50">
                      <td className="py-3.5 px-4 font-medium text-[#0F0F0E] whitespace-nowrap">
                        <Link
                          to={`/author/${u.id}`}
                          className="hover:text-[#1E3A8A] transition-colors"
                        >
                          {u.username}
                        </Link>
                        {u.id === user.id && (
                          <span className="ml-2 text-xs text-[#6B6A66]">(you)</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#6B6A66]">{u.email}</td>
                      <td className="py-3.5 px-4">
                        <select
                          aria-label={`Role for ${u.username}`}
                          value={u.role}
                          disabled={u.id === user.id}
                          onChange={(e) => handleRoleChange(u.id, e.target.value as UserRole)}
                          className="px-2.5 py-1 text-xs bg-white border border-[#E5E5E3] rounded-md text-[#0F0F0E] disabled:opacity-50"
                        >
                          <option value="reader">Reader</option>
                          <option value="author">Author</option>
                          <option value="admin">Admin</option>
                        </select>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#6B6A66] whitespace-nowrap tabular-nums">
                        {formatDate(u.createdAt)}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        {u.id !== user.id && (
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmState({ type: 'user', id: u.id, label: u.username })
                            }
                            className="p-1 text-[#6B6A66] hover:text-[#991B1B]"
                            aria-label={`Delete ${u.username}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Comments Moderation Table */}
          {tab === 'comments' && (
            <div className="mt-6 overflow-x-auto border border-[#E5E5E3] rounded-xl">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E5E5E3] bg-[#F8F8F7] text-[11px] uppercase tracking-wider text-[#6B6A66]">
                    <th className="py-3 px-4 font-semibold">Author</th>
                    <th className="py-3 px-4 font-semibold">Comment</th>
                    <th className="py-3 px-4 font-semibold">Article</th>
                    <th className="py-3 px-4 font-semibold">Date</th>
                    <th className="py-3 px-4 font-semibold text-right">Moderate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E5E3] text-sm">
                  {comments.map((c) => (
                    <tr key={c.id} className="hover:bg-[#F8F8F7]/50">
                      <td className="py-3.5 px-4 text-xs font-medium text-[#0F0F0E] whitespace-nowrap">
                        {c.author.username}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#292826] max-w-md">
                        <p className="line-clamp-2">{c.content}</p>
                      </td>
                      <td className="py-3.5 px-4 text-xs max-w-[180px] truncate">
                        <Link
                          to={`/post/${c.postSlug || c.postId}`}
                          className="text-[#1E3A8A] hover:underline underline-offset-4"
                        >
                          {c.postTitle}
                        </Link>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#6B6A66] whitespace-nowrap tabular-nums">
                        {formatDate(c.createdAt)}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmState({
                              type: 'comment',
                              id: c.id,
                              label: `comment by ${c.author.username}`,
                            })
                          }
                          className="p-1 text-[#6B6A66] hover:text-[#991B1B]"
                          aria-label="Delete comment"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      <ConfirmModal
        open={Boolean(confirmState)}
        title={`Delete ${confirmState?.type || 'item'}?`}
        description={`Are you sure you want to permanently remove “${confirmState?.label || ''}”?`}
        confirmLabel="Confirm removal"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmState(null)}
      />
    </div>
  );
}
