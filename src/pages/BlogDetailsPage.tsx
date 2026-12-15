import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Pencil, Trash2 } from 'lucide-react';
import { getApiError, postsApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatDate, type Post } from '../types/blog';
import { EditorialImage } from '../components/EditorialImage';
import { Avatar } from '../components/Avatar';
import { RichContent } from '../components/RichContent';
import { CommentSection } from '../components/CommentSection';
import { ConfirmModal } from '../components/ConfirmModal';
import { PostCard } from '../components/PostCard';

export function BlogDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [post, setPost] = useState<Post | null>(null);
  const [related, setRelated] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [showDelete, setShowDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadPost() {
      if (!id) return;
      setLoading(true);
      setError(null);
      try {
        const { post: loaded } = await postsApi.get(id);
        if (!active) return;
        setPost(loaded);
        const rel = await postsApi.list({ category: loaded.category, limit: 4 });
        if (active) {
          setRelated(rel.posts.filter((p) => p.id !== loaded.id).slice(0, 3));
        }
      } catch (err) {
        if (active) setError(getApiError(err, 'Article not found.'));
      } finally {
        if (active) setLoading(false);
      }
    }
    loadPost();
    window.scrollTo(0, 0);
    return () => {
      active = false;
    };
  }, [id]);

  useEffect(() => {
    function handleScroll() {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight <= 0) {
        setScrollProgress(0);
        return;
      }
      setScrollProgress(Math.min(100, Math.max(0, (window.scrollY / docHeight) * 100)));
    }
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  async function handleDeletePost() {
    if (!post) return;
    setDeleting(true);
    try {
      await postsApi.remove(post.id);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(getApiError(err, 'Could not delete article.'));
      setShowDelete(false);
    } finally {
      setDeleting(false);
    }
  }

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-24 text-center text-sm text-[#6B6A66]">
        Loading article...
      </div>
    );
  }

  if (error || !post) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-24 text-center">
        <h1 className="font-serif text-3xl font-medium text-[#0F0F0E]">Article unavailable</h1>
        <p className="mt-2.5 text-sm text-[#6B6A66]">{error || 'This essay could not be found.'}</p>
        <Link
          to="/explore"
          className="mt-6 inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#1E3A8A] rounded-lg"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Explore
        </Link>
      </div>
    );
  }

  const canEdit = Boolean(user && (user.id === post.authorId || user.role === 'admin'));

  return (
    <article>
      {/* Thin editorial reading depth bar */}
      <div
        className="fixed top-16 left-0 right-0 h-[2px] bg-transparent z-30 pointer-events-none"
        aria-hidden="true"
      >
        <div
          className="h-full bg-[#1E3A8A] transition-transform duration-150 origin-left"
          style={{ transform: `scaleX(${scrollProgress / 100})` }}
        />
      </div>

      {/* Header Column */}
      <header className="max-w-3xl mx-auto px-4 sm:px-6 pt-10 sm:pt-14">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <Link
            to="/explore"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6B6A66] hover:text-[#0F0F0E] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            All Articles
          </Link>

          {canEdit && (
            <div className="flex items-center gap-2">
              <Link
                to={`/edit/${post.id}`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0F0F0E] border border-[#E5E5E3] rounded-md hover:bg-[#F8F8F7] transition-colors"
              >
                <Pencil className="w-3.5 h-3.5" />
                Edit
              </Link>
              <button
                type="button"
                onClick={() => setShowDelete(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#991B1B] border border-[#E5E5E3] rounded-md hover:bg-[#FEF2F2] transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete
              </button>
            </div>
          )}
        </div>

        {/* Unboxed editorial metadata line */}
        <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B6A66]">
          <Link
            to={`/explore?category=${encodeURIComponent(post.category)}`}
            className="font-semibold text-[#1E3A8A] hover:underline underline-offset-4"
          >
            {post.category}
          </Link>
          {post.status === 'draft' && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-[#9A3412]">Draft Preview</span>
            </>
          )}
          <span aria-hidden="true">·</span>
          <time dateTime={post.createdAt}>{formatDate(post.createdAt)}</time>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{post.readingTime} min read</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{post.views.toLocaleString()} views</span>
        </div>

        <h1 className="mt-4 font-serif text-3xl sm:text-5xl font-medium tracking-tight text-[#0F0F0E] leading-[1.14]">
          {post.title}
        </h1>

        {post.subtitle && (
          <p className="mt-4 text-lg sm:text-xl leading-relaxed text-[#6B6A66]">{post.subtitle}</p>
        )}

        {/* Author Byline */}
        <div className="mt-8 py-5 border-y border-[#E5E5E3] flex flex-wrap items-center justify-between gap-4">
          <Link to={`/author/${post.author.id}`} className="flex items-center gap-3 group">
            <Avatar name={post.author.username} src={post.author.profileImage} size="md" />
            <div>
              <p className="text-sm font-semibold text-[#0F0F0E] group-hover:text-[#1E3A8A] transition-colors">
                {post.author.username}
              </p>
              <p className="text-xs text-[#6B6A66]">
                Published {formatDate(post.createdAt)}
                {post.updatedAt !== post.createdAt ? ` · Updated ${formatDate(post.updatedAt)}` : ''}
              </p>
            </div>
          </Link>

          <a
            href="#comments"
            className="text-xs font-medium text-[#6B6A66] hover:text-[#1E3A8A] transition-colors tabular-nums"
          >
            {post.commentCount} {post.commentCount === 1 ? 'comment' : 'comments'}
          </a>
        </div>
      </header>

      {/* Cover Photograph */}
      {post.coverImage && (
        <figure className="max-w-5xl mx-auto px-4 sm:px-6 mt-10">
          <EditorialImage
            src={post.coverImage}
            alt={post.title}
            categoryLabel={post.category}
            aspectClass="aspect-[16/9]"
            className="rounded-xl"
          />
        </figure>
      )}

      {/* Main Long-Form Essay Measure (65-75ch) */}
      <div className="max-w-2xl mx-auto px-4 sm:px-6 mt-10">
        <RichContent content={post.content} enableDropCap />

        {/* Unboxed Tags List */}
        {post.tags.length > 0 && (
          <div className="mt-12 pt-6 border-t border-[#E5E5E3] flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#6B6A66]">
            <span className="uppercase tracking-widest font-medium">Filed under</span>
            {post.tags.map((t) => (
              <Link
                key={t}
                to={`/explore?tag=${encodeURIComponent(t)}`}
                className="text-sm text-[#292826] hover:text-[#1E3A8A] hover:underline underline-offset-4 transition-colors"
              >
                #{t}
              </Link>
            ))}
          </div>
        )}

        {/* Author Biography Card */}
        <div className="mt-10 p-6 bg-[#F8F8F7] border border-[#E5E5E3] rounded-xl flex flex-col sm:flex-row items-start gap-4">
          <Link to={`/author/${post.author.id}`} className="shrink-0">
            <Avatar name={post.author.username} src={post.author.profileImage} size="lg" />
          </Link>
          <div className="min-w-0">
            <p className="text-xs uppercase tracking-widest text-[#6B6A66]">Written by</p>
            <Link
              to={`/author/${post.author.id}`}
              className="mt-1 font-serif text-xl font-medium text-[#0F0F0E] hover:text-[#1E3A8A] transition-colors block"
            >
              {post.author.username}
            </Link>
            <p className="mt-1.5 text-sm leading-relaxed text-[#6B6A66]">
              {post.author.bio || 'Independent contributor on Blogify.'}
            </p>
            <Link
              to={`/author/${post.author.id}`}
              className="mt-3 inline-block text-xs font-semibold text-[#1E3A8A] hover:underline underline-offset-4"
            >
              View author profile
            </Link>
          </div>
        </div>

        {/* Interactive Threaded Comments */}
        {post.status === 'published' && (
          <CommentSection postId={post.id} postAuthorId={post.authorId} />
        )}
      </div>

      {/* Related Articles */}
      {related.length > 0 && (
        <section className="max-w-6xl mx-auto px-4 sm:px-6 mt-20 pt-14 border-t border-[#E5E5E3]">
          <div className="flex items-baseline justify-between mb-8">
            <h2 className="font-serif text-2xl font-medium text-[#0F0F0E]">
              More in {post.category}
            </h2>
            <Link
              to={`/explore?category=${encodeURIComponent(post.category)}`}
              className="text-sm font-medium text-[#1E3A8A] hover:underline underline-offset-4"
            >
              View all
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {related.map((item) => (
              <PostCard key={item.id} post={item} variant="grid" />
            ))}
          </div>
        </section>
      )}

      <ConfirmModal
        open={showDelete}
        title="Delete this article?"
        description="This will permanently remove the article and all associated reader comments. This action cannot be undone."
        confirmLabel="Delete article"
        loading={deleting}
        onConfirm={handleDeletePost}
        onCancel={() => setShowDelete(false)}
      />
    </article>
  );
}
