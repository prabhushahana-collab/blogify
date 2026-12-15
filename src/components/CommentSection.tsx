import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CornerDownRight, Pencil, Trash2 } from 'lucide-react';
import { commentsApi, getApiError } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatDate, type CommentItem } from '../types/blog';
import { Avatar } from './Avatar';
import { ConfirmModal } from './ConfirmModal';

interface CommentSectionProps {
  postId: string;
  postAuthorId: string;
}

export function CommentSection({ postId, postAuthorId }: CommentSectionProps) {
  const { user } = useAuth();
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [newContent, setNewContent] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<CommentItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function loadComments() {
    setLoading(true);
    try {
      const res = await commentsApi.list(postId);
      setComments(res.comments);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadComments();
  }, [postId]);

  async function handleAddComment(e: React.FormEvent) {
    e.preventDefault();
    if (!newContent.trim()) return;
    setSubmitting(true);
    setError(null);
    try {
      const { comment } = await commentsApi.create(postId, { content: newContent.trim() });
      setComments((prev) => [...prev, comment]);
      setNewContent('');
    } catch (err) {
      setError(getApiError(err, 'Unable to post comment.'));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleReplySubmit(e: React.FormEvent, parentId: string) {
    e.preventDefault();
    if (!replyText.trim()) return;
    setSubmitting(true);
    setError(null);
    try {
      const { comment } = await commentsApi.create(postId, {
        content: replyText.trim(),
        parentCommentId: parentId,
      });
      setComments((prev) => [...prev, comment]);
      setReplyingTo(null);
      setReplyText('');
    } catch (err) {
      setError(getApiError(err, 'Unable to post reply.'));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleEditSave(commentId: string) {
    if (!editText.trim()) return;
    setSubmitting(true);
    setError(null);
    try {
      const { comment } = await commentsApi.update(commentId, editText.trim());
      setComments((prev) => prev.map((c) => (c.id === commentId ? comment : c)));
      setEditingId(null);
      setEditText('');
    } catch (err) {
      setError(getApiError(err, 'Unable to update comment.'));
    } finally {
      setSubmitting(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await commentsApi.remove(deleteTarget.id);
      setComments((prev) =>
        prev.filter((c) => c.id !== deleteTarget.id && c.parentCommentId !== deleteTarget.id)
      );
      setDeleteTarget(null);
    } catch (err) {
      setError(getApiError(err, 'Unable to delete comment.'));
    } finally {
      setDeleting(false);
    }
  }

  const rootComments = comments.filter((c) => !c.parentCommentId);
  const repliesByParent = new Map<string, CommentItem[]>();
  for (const c of comments) {
    if (c.parentCommentId) {
      const list = repliesByParent.get(c.parentCommentId) || [];
      list.push(c);
      repliesByParent.set(c.parentCommentId, list);
    }
  }

  function renderCommentNode(item: CommentItem, isReply = false) {
    const canModify = Boolean(user && (user.id === item.userId || user.role === 'admin'));
    const isEditing = editingId === item.id;
    const isPostAuthor = item.userId === postAuthorId;

    return (
      <div
        key={item.id}
        className={`${isReply ? 'ml-8 sm:ml-11 pt-4 mt-4 border-t border-[#E5E5E3]/70' : 'py-6 border-b border-[#E5E5E3] last:border-b-0'}`}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <Link to={`/author/${item.author.id}`}>
              <Avatar name={item.author.username} src={item.author.profileImage} size="sm" />
            </Link>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <Link
                  to={`/author/${item.author.id}`}
                  className="font-semibold text-[#0F0F0E] hover:text-[#1E3A8A] transition-colors"
                >
                  {item.author.username}
                </Link>
                {isPostAuthor && (
                  <>
                    <span aria-hidden="true" className="text-[#6B6A66]">·</span>
                    <span className="font-medium text-[#1E3A8A]">Author</span>
                  </>
                )}
                {item.author.role === 'admin' && !isPostAuthor && (
                  <>
                    <span aria-hidden="true" className="text-[#6B6A66]">·</span>
                    <span className="font-medium text-[#1E3A8A]">Editor</span>
                  </>
                )}
                <span aria-hidden="true" className="text-[#6B6A66]">·</span>
                <time dateTime={item.createdAt} className="text-[#6B6A66]">
                  {formatDate(item.createdAt)}
                </time>
                {item.updatedAt !== item.createdAt && (
                  <span className="text-[#6B6A66]">(edited)</span>
                )}
              </div>
            </div>
          </div>

          {canModify && !isEditing && (
            <div className="flex items-center gap-1 shrink-0">
              {user?.id === item.userId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(item.id);
                    setEditText(item.content);
                  }}
                  className="p-1.5 text-[#6B6A66] hover:text-[#0F0F0E] rounded transition-colors"
                  aria-label="Edit comment"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setDeleteTarget(item)}
                className="p-1.5 text-[#6B6A66] hover:text-[#991B1B] rounded transition-colors"
                aria-label="Delete comment"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        {isEditing ? (
          <div className="mt-3 ml-9 space-y-2.5">
            <textarea
              rows={3}
              value={editText}
              onChange={(e) => setEditText(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[#E5E5E3] rounded-lg focus:outline-none focus:border-[#1E3A8A]"
            />
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleEditSave(item.id)}
                className="px-3.5 py-1.5 text-xs font-medium text-white bg-[#1E3A8A] rounded-md"
              >
                Save changes
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setEditText('');
                }}
                className="px-3.5 py-1.5 text-xs font-medium text-[#6B6A66] hover:text-[#0F0F0E]"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <p className="mt-2.5 ml-9 text-sm sm:text-[15px] leading-relaxed text-[#292826] whitespace-pre-wrap">
            {item.content}
          </p>
        )}

        {user && !isEditing && (
          <div className="mt-2.5 ml-9">
            <button
              type="button"
              onClick={() => {
                setReplyingTo(replyingTo === item.id ? null : item.id);
                setReplyText('');
              }}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#6B6A66] hover:text-[#1E3A8A] transition-colors"
            >
              <CornerDownRight className="w-3.5 h-3.5" />
              Reply
            </button>
          </div>
        )}

        {replyingTo === item.id && (
          <form
            onSubmit={(e) => handleReplySubmit(e, item.parentCommentId || item.id)}
            className="mt-3 ml-9 space-y-2.5"
          >
            <textarea
              rows={2}
              required
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              placeholder={`Reply to ${item.author.username}...`}
              className="w-full px-3 py-2 text-sm bg-[#F8F8F7] border border-[#E5E5E3] rounded-lg focus:bg-white focus:outline-none focus:border-[#1E3A8A]"
            />
            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={submitting}
                className="px-3.5 py-1.5 text-xs font-medium text-white bg-[#1E3A8A] rounded-md"
              >
                Post reply
              </button>
              <button
                type="button"
                onClick={() => setReplyingTo(null)}
                className="px-3 py-1.5 text-xs text-[#6B6A66] hover:text-[#0F0F0E]"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {!isReply &&
          (repliesByParent.get(item.id) || []).map((reply) => renderCommentNode(reply, true))}
      </div>
    );
  }

  return (
    <section id="comments" className="mt-16 pt-12 border-t border-[#E5E5E3]">
      <div className="flex items-baseline justify-between gap-4 mb-6">
        <h2 className="font-serif text-2xl font-medium text-[#0F0F0E]">
          Reader Discussion{' '}
          <span className="font-mono text-base font-normal text-[#6B6A66] tabular-nums">
            ({comments.length})
          </span>
        </h2>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-5 p-3.5 text-sm text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-lg"
        >
          {error}
        </div>
      )}

      {user ? (
        <form onSubmit={handleAddComment} className="mb-8">
          <label htmlFor="new-comment" className="sr-only">
            Add a comment
          </label>
          <textarea
            id="new-comment"
            rows={3}
            required
            maxLength={2000}
            value={newContent}
            onChange={(e) => setNewContent(e.target.value)}
            placeholder="Share a thoughtful response or question..."
            className="w-full px-4 py-3 text-sm bg-[#F8F8F7] border border-[#E5E5E3] rounded-xl text-[#0F0F0E] placeholder:text-[#6B6A66] focus:bg-white focus:outline-none focus:border-[#1E3A8A] focus:ring-2 focus:ring-[#1E3A8A]/15"
          />
          <div className="mt-3 flex items-center justify-between gap-4">
            <span className="text-xs text-[#6B6A66]">
              Commenting as <strong className="text-[#0F0F0E]">{user.username}</strong>
            </span>
            <button
              type="submit"
              disabled={submitting || !newContent.trim()}
              className="px-5 py-2 text-sm font-medium text-white bg-[#1E3A8A] hover:bg-[#172E6E] rounded-lg transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {submitting ? 'Posting...' : 'Post comment'}
            </button>
          </div>
        </form>
      ) : (
        <div className="mb-8 p-6 bg-[#F8F8F7] border border-[#E5E5E3] rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-sm text-[#292826]">
            Sign in or create a free account to join the discussion and reply to readers.
          </p>
          <div className="flex items-center gap-3 shrink-0">
            <Link
              to="/login"
              className="px-4 py-2 text-sm font-medium text-white bg-[#1E3A8A] hover:bg-[#172E6E] rounded-lg whitespace-nowrap"
            >
              Sign in
            </Link>
            <Link
              to="/register"
              className="px-4 py-2 text-sm font-medium text-[#0F0F0E] border border-[#E5E5E3] bg-white hover:bg-[#F8F8F7] rounded-lg whitespace-nowrap"
            >
              Register
            </Link>
          </div>
        </div>
      )}

      {loading ? (
        <p className="py-8 text-sm text-[#6B6A66]">Loading discussion...</p>
      ) : rootComments.length === 0 ? (
        <p className="py-8 text-sm text-[#6B6A66]">
          No comments yet. Be the first reader to share a reflection.
        </p>
      ) : (
        <div>{rootComments.map((c) => renderCommentNode(c, false))}</div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete comment?"
        description="This comment and any direct replies to it will be permanently removed."
        confirmLabel="Delete comment"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </section>
  );
}
