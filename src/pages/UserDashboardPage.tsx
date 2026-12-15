import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Eye, Pencil, PenSquare, Trash2 } from 'lucide-react';
import { getApiError, postsApi, usersApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatDate, type DashboardSummary, type Post } from '../types/blog';
import { Avatar } from '../components/Avatar';
import { ConfirmModal } from '../components/ConfirmModal';

export function UserDashboardPage() {
  const { user, setUserDirect } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = (searchParams.get('tab') as 'posts' | 'activity' | 'profile') || 'posts';

  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');
  const [deleteTarget, setDeleteTarget] = useState<Post | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  // Profile edit form state
  const [username, setUsername] = useState(user?.username || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [profileImage, setProfileImage] = useState(user?.profileImage || '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  async function loadSummary() {
    setLoading(true);
    try {
      const data = await usersApi.dashboardSummary();
      setSummary(data);
    } catch (err) {
      setActionError(getApiError(err, 'Unable to load dashboard data.'));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadSummary();
  }, []);

  useEffect(() => {
    if (user) {
      setUsername(user.username);
      setBio(user.bio);
      setProfileImage(user.profileImage);
    }
  }, [user]);

  function switchTab(tab: 'posts' | 'activity' | 'profile') {
    setSearchParams(tab === 'posts' ? {} : { tab });
  }

  async function togglePublishStatus(post: Post) {
    setActionError(null);
    const nextStatus = post.status === 'published' ? 'draft' : 'published';
    try {
      await postsApi.update(post.id, { status: nextStatus });
      await loadSummary();
    } catch (err) {
      setActionError(getApiError(err, 'Failed to update post status.'));
    }
  }

  async function handleDeletePost() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await postsApi.remove(deleteTarget.id);
      setDeleteTarget(null);
      await loadSummary();
    } catch (err) {
      setActionError(getApiError(err, 'Failed to delete post.'));
    } finally {
      setDeleting(false);
    }
  }

  async function handleProfileSave(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    setProfileMsg(null);
    try {
      const { user: updated } = await usersApi.updateProfile({
        username: username.trim(),
        bio: bio.trim(),
        profileImage: profileImage.trim(),
      });
      setUserDirect(updated);
      setProfileMsg({ type: 'success', text: 'Profile updated successfully.' });
    } catch (err) {
      setProfileMsg({ type: 'error', text: getApiError(err, 'Could not update profile.') });
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleUpgradeToAuthor() {
    setSavingProfile(true);
    setProfileMsg(null);
    try {
      const { user: updated } = await usersApi.updateProfile({ role: 'author' });
      setUserDirect(updated);
      setProfileMsg({
        type: 'success',
        text: 'Your account now has Author privileges. You can start publishing articles.',
      });
    } catch (err) {
      setProfileMsg({ type: 'error', text: getApiError(err, 'Unable to upgrade role.') });
    } finally {
      setSavingProfile(false);
    }
  }

  const filteredPosts = (summary?.posts || []).filter((p) =>
    statusFilter === 'all' ? true : p.status === statusFilter
  );

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
      {/* Header */}
      <header className="pb-8 border-b border-[#E5E5E3] flex flex-col sm:flex-row sm:items-end justify-between gap-5">
        <div>
          <p className="text-xs font-medium uppercase tracking-widest text-[#6B6A66]">
            Personal Workspace
          </p>
          <h1 className="mt-1.5 font-serif text-3xl sm:text-4xl font-medium text-[#0F0F0E]">
            {user?.username}&apos;s Dashboard
          </h1>
          <p className="mt-1.5 text-sm text-[#6B6A66] capitalize">
            {user?.role} account ·{' '}
            <Link
              to={`/author/${user?.id}`}
              className="text-[#1E3A8A] hover:underline underline-offset-4 normal-case"
            >
              View public profile
            </Link>
          </p>
        </div>

        <div className="flex items-center gap-3">
          {user?.role === 'admin' && (
            <Link
              to="/admin"
              className="px-4 py-2 text-sm font-medium text-[#0F0F0E] border border-[#E5E5E3] rounded-lg hover:bg-[#F8F8F7] transition-colors whitespace-nowrap"
            >
              Admin Console
            </Link>
          )}
          <Link
            to="/create"
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#1E3A8A] hover:bg-[#172E6E] rounded-lg transition-colors whitespace-nowrap"
          >
            <PenSquare className="w-4 h-4" />
            New Article
          </Link>
        </div>
      </header>

      {/* 4-Column KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border-b border-[#E5E5E3] divide-y sm:divide-y-0 sm:divide-x divide-[#E5E5E3]">
        <div className="py-6 sm:pr-6">
          <p className="text-xs uppercase tracking-widest text-[#6B6A66]">Published</p>
          <p className="mt-2 font-serif text-3xl font-medium text-[#0F0F0E] tabular-nums">
            {summary?.stats.publishedCount ?? 0}
          </p>
        </div>
        <div className="py-6 sm:px-6">
          <p className="text-xs uppercase tracking-widest text-[#6B6A66]">Drafts</p>
          <p className="mt-2 font-serif text-3xl font-medium text-[#0F0F0E] tabular-nums">
            {summary?.stats.draftCount ?? 0}
          </p>
        </div>
        <div className="py-6 sm:px-6">
          <p className="text-xs uppercase tracking-widest text-[#6B6A66]">Total Reads</p>
          <p className="mt-2 font-serif text-3xl font-medium text-[#0F0F0E] tabular-nums">
            {(summary?.stats.totalViews ?? 0).toLocaleString()}
          </p>
        </div>
        <div className="py-6 sm:pl-6">
          <p className="text-xs uppercase tracking-widest text-[#6B6A66]">Comments Received</p>
          <p className="mt-2 font-serif text-3xl font-medium text-[#0F0F0E] tabular-nums">
            {summary?.stats.totalCommentsReceived ?? 0}
          </p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="mt-8 flex items-center gap-1 p-1 bg-[#F8F8F7] border border-[#E5E5E3] rounded-lg w-fit">
        {(
          [
            { id: 'posts', label: 'Manage Articles' },
            { id: 'activity', label: 'Recent Activity' },
            { id: 'profile', label: 'Profile Settings' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => switchTab(tab.id)}
            className={`px-4 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              activeTab === tab.id
                ? 'bg-white text-[#0F0F0E] shadow-xs'
                : 'text-[#6B6A66] hover:text-[#0F0F0E]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {actionError && (
        <div
          role="alert"
          className="mt-6 p-3.5 text-sm text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-lg"
        >
          {actionError}
        </div>
      )}

      {/* Tab 1: Manage Posts */}
      {activeTab === 'posts' && (
        <section className="mt-8">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
            <h2 className="font-serif text-xl font-medium text-[#0F0F0E]">Your Articles</h2>
            <div className="flex items-center gap-1.5">
              {(['all', 'published', 'draft'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1 text-xs font-medium rounded-md capitalize transition-colors ${
                    statusFilter === st
                      ? 'bg-[#0F0F0E] text-white'
                      : 'text-[#6B6A66] hover:bg-[#F8F8F7]'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <p className="py-12 text-sm text-[#6B6A66]">Loading your articles...</p>
          ) : filteredPosts.length === 0 ? (
            <div className="py-14 px-6 border border-[#E5E5E3] rounded-xl text-center bg-[#F8F8F7]">
              <p className="font-serif text-xl text-[#0F0F0E]">No articles in this view</p>
              <p className="mt-1.5 text-sm text-[#6B6A66]">
                {user?.role === 'reader'
                  ? 'Upgrade to an Author account in Profile Settings to start writing.'
                  : 'Start a new draft or publish your first essay to see it here.'}
              </p>
              <Link
                to="/create"
                className="mt-5 inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#1E3A8A] rounded-lg"
              >
                <PenSquare className="w-4 h-4" />
                Write an article
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto border border-[#E5E5E3] rounded-xl">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E5E5E3] bg-[#F8F8F7] text-[11px] uppercase tracking-wider text-[#6B6A66]">
                    <th className="py-3 px-4 font-semibold">Article</th>
                    <th className="py-3 px-4 font-semibold">Category</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-4 font-semibold text-right">Reads</th>
                    <th className="py-3 px-4 font-semibold">Updated</th>
                    <th className="py-3 px-4 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E5E3] text-sm">
                  {filteredPosts.map((post) => (
                    <tr key={post.id} className="hover:bg-[#F8F8F7]/60 transition-colors">
                      <td className="py-3.5 px-4 max-w-xs">
                        <Link
                          to={`/post/${post.slug}`}
                          className="font-serif font-medium text-[#0F0F0E] hover:text-[#1E3A8A] block truncate"
                        >
                          {post.title}
                        </Link>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#6B6A66] whitespace-nowrap">
                        {post.category}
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
                      <td className="py-3.5 px-4 text-xs text-[#6B6A66] text-right tabular-nums">
                        {post.views.toLocaleString()}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#6B6A66] whitespace-nowrap tabular-nums">
                        {formatDate(post.updatedAt)}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => togglePublishStatus(post)}
                            className="px-2.5 py-1 text-xs font-medium text-[#1E3A8A] hover:underline underline-offset-4 whitespace-nowrap"
                          >
                            {post.status === 'published' ? 'Unpublish' : 'Publish'}
                          </button>
                          <Link
                            to={`/post/${post.slug}`}
                            className="p-1.5 text-[#6B6A66] hover:text-[#0F0F0E]"
                            aria-label="View article"
                          >
                            <Eye className="w-4 h-4" />
                          </Link>
                          <Link
                            to={`/edit/${post.id}`}
                            className="p-1.5 text-[#6B6A66] hover:text-[#0F0F0E]"
                            aria-label="Edit article"
                          >
                            <Pencil className="w-4 h-4" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(post)}
                            className="p-1.5 text-[#6B6A66] hover:text-[#991B1B]"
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
        </section>
      )}

      {/* Tab 2: Recent Activity */}
      {activeTab === 'activity' && (
        <section className="mt-8 max-w-3xl">
          <h2 className="font-serif text-xl font-medium text-[#0F0F0E] mb-4">
            Recent Comments on Your Articles
          </h2>
          {!summary || summary.recentComments.length === 0 ? (
            <p className="py-10 text-sm text-[#6B6A66]">
              No reader comments received on your published articles yet.
            </p>
          ) : (
            <div className="divide-y divide-[#E5E5E3] border-y border-[#E5E5E3]">
              {summary.recentComments.map((item) => (
                <div key={item.id} className="py-4">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B6A66]">
                    <span className="font-semibold text-[#0F0F0E]">{item.author.username}</span>
                    <span>commented on</span>
                    <Link
                      to={`/post/${item.postSlug || item.postId}`}
                      className="font-medium text-[#1E3A8A] hover:underline underline-offset-4"
                    >
                      {item.postTitle}
                    </Link>
                    <span aria-hidden="true">·</span>
                    <time dateTime={item.createdAt}>{formatDate(item.createdAt)}</time>
                  </div>
                  <p className="mt-1.5 text-sm text-[#292826] leading-relaxed">{item.content}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Tab 3: Profile Settings */}
      {activeTab === 'profile' && (
        <section className="mt-8 max-w-xl">
          <h2 className="font-serif text-xl font-medium text-[#0F0F0E]">Edit Profile</h2>
          <p className="mt-1 text-sm text-[#6B6A66]">
            Customize how your name, biography, and portrait appear alongside your stories and
            comments.
          </p>

          {user?.role === 'reader' && (
            <div className="mt-6 p-5 bg-[#F8F8F7] border border-[#E5E5E3] rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-[#0F0F0E]">Want to publish essays?</p>
                <p className="mt-0.5 text-xs text-[#6B6A66]">
                  Upgrade from Reader to Author to unlock the writing studio.
                </p>
              </div>
              <button
                type="button"
                disabled={savingProfile}
                onClick={handleUpgradeToAuthor}
                className="px-4 py-2 text-xs font-medium text-white bg-[#1E3A8A] hover:bg-[#172E6E] rounded-lg whitespace-nowrap shrink-0"
              >
                Switch to Author
              </button>
            </div>
          )}

          <form onSubmit={handleProfileSave} className="mt-6 space-y-5">
            {profileMsg && (
              <div
                role="status"
                className={`p-3.5 text-sm rounded-lg border ${
                  profileMsg.type === 'success'
                    ? 'bg-[#F0FDF4] border-[#BBF7D0] text-[#14532D]'
                    : 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
                }`}
              >
                {profileMsg.text}
              </div>
            )}

            <div className="flex items-center gap-4">
              <Avatar name={username || user?.username || 'U'} src={profileImage} size="lg" />
              <div className="flex-1">
                <label
                  htmlFor="prof-img"
                  className="block text-xs font-semibold text-[#0F0F0E] mb-1.5"
                >
                  Profile Image URL (optional)
                </label>
                <input
                  id="prof-img"
                  type="url"
                  value={profileImage}
                  onChange={(e) => setProfileImage(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3.5 py-2 text-sm border border-[#E5E5E3] rounded-lg focus:outline-none focus:border-[#1E3A8A]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="prof-name" className="block text-xs font-semibold text-[#0F0F0E] mb-1.5">
                Display Name
              </label>
              <input
                id="prof-name"
                type="text"
                required
                minLength={2}
                maxLength={40}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-[#E5E5E3] rounded-lg focus:outline-none focus:border-[#1E3A8A]"
              />
            </div>

            <div>
              <label htmlFor="prof-bio" className="block text-xs font-semibold text-[#0F0F0E] mb-1.5">
                Short Biography
              </label>
              <textarea
                id="prof-bio"
                rows={4}
                maxLength={500}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Tell readers what you write and think about..."
                className="w-full px-3.5 py-2.5 text-sm border border-[#E5E5E3] rounded-lg focus:outline-none focus:border-[#1E3A8A]"
              />
            </div>

            <button
              type="submit"
              disabled={savingProfile}
              className="px-5 py-2.5 text-sm font-medium text-white bg-[#1E3A8A] hover:bg-[#172E6E] rounded-lg transition-colors disabled:opacity-60"
            >
              {savingProfile ? 'Saving changes...' : 'Save profile'}
            </button>
          </form>
        </section>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete article?"
        description={`“${deleteTarget?.title || ''}” and all of its comments will be permanently deleted.`}
        confirmLabel="Delete article"
        loading={deleting}
        onConfirm={handleDeletePost}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
