import { Link } from 'react-router-dom';
import { formatDate, type Post } from '../types/blog';
import { EditorialImage } from './EditorialImage';
import { Avatar } from './Avatar';

interface PostCardProps {
  post: Post;
  variant?: 'grid' | 'row';
}

export function PostCard({ post, variant = 'grid' }: PostCardProps) {
  if (variant === 'row') {
    return (
      <article className="group py-7 border-b border-[#E5E5E3] last:border-b-0 grid grid-cols-1 sm:grid-cols-12 gap-5 sm:gap-7 items-start">
        <div className="sm:col-span-8 flex flex-col justify-between">
          {/* Unboxed quiet editorial metadata */}
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B6A66]">
            <Link
              to={`/explore?category=${encodeURIComponent(post.category)}`}
              className="font-medium text-[#1E3A8A] hover:underline underline-offset-4"
            >
              {post.category}
            </Link>
            <span aria-hidden="true">·</span>
            <time dateTime={post.createdAt}>{formatDate(post.createdAt)}</time>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{post.readingTime} min read</span>
          </div>

          <Link to={`/post/${post.slug}`} className="mt-2 block">
            <h3 className="font-serif text-xl sm:text-2xl font-medium text-[#0F0F0E] group-hover:text-[#1E3A8A] transition-colors leading-snug">
              {post.title}
            </h3>
            {post.subtitle && (
              <p className="mt-2 text-sm sm:text-[15px] leading-relaxed text-[#6B6A66] line-clamp-2">
                {post.subtitle}
              </p>
            )}
          </Link>

          <div className="mt-4 flex items-center justify-between gap-4">
            <Link
              to={`/author/${post.author.id}`}
              className="inline-flex items-center gap-2 text-xs text-[#292826] hover:text-[#1E3A8A] transition-colors"
            >
              <Avatar name={post.author.username} src={post.author.profileImage} size="sm" />
              <span className="font-medium">{post.author.username}</span>
            </Link>
            <span className="text-xs text-[#6B6A66] tabular-nums">
              {post.views.toLocaleString()} views · {post.commentCount}{' '}
              {post.commentCount === 1 ? 'comment' : 'comments'}
            </span>
          </div>
        </div>

        <Link to={`/post/${post.slug}`} className="sm:col-span-4 block overflow-hidden rounded-lg">
          <EditorialImage
            src={post.coverImage}
            alt={post.title}
            categoryLabel={post.category}
            aspectClass="aspect-[4/3]"
            className="rounded-lg"
          />
        </Link>
      </article>
    );
  }

  return (
    <article className="group flex flex-col">
      <Link to={`/post/${post.slug}`} className="block overflow-hidden rounded-lg">
        <EditorialImage
          src={post.coverImage}
          alt={post.title}
          categoryLabel={post.category}
          aspectClass="aspect-[4/3]"
          className="rounded-lg"
        />
      </Link>

      <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-[#6B6A66]">
        <Link
          to={`/explore?category=${encodeURIComponent(post.category)}`}
          className="font-medium text-[#1E3A8A] hover:underline underline-offset-4"
        >
          {post.category}
        </Link>
        <span aria-hidden="true">·</span>
        <time dateTime={post.createdAt}>{formatDate(post.createdAt)}</time>
        <span aria-hidden="true">·</span>
        <span className="tabular-nums">{post.readingTime} min read</span>
      </div>

      <Link to={`/post/${post.slug}`} className="mt-2 block">
        <h3 className="font-serif text-xl font-medium text-[#0F0F0E] group-hover:text-[#1E3A8A] transition-colors leading-snug">
          {post.title}
        </h3>
        {post.subtitle && (
          <p className="mt-2 text-sm leading-relaxed text-[#6B6A66] line-clamp-2">
            {post.subtitle}
          </p>
        )}
      </Link>

      <div className="mt-auto pt-4 flex items-center justify-between gap-3">
        <Link
          to={`/author/${post.author.id}`}
          className="inline-flex items-center gap-2 text-xs text-[#292826] hover:text-[#1E3A8A] transition-colors"
        >
          <Avatar name={post.author.username} src={post.author.profileImage} size="sm" />
          <span className="font-medium truncate max-w-[140px]">{post.author.username}</span>
        </Link>
        <span className="text-xs text-[#6B6A66] tabular-nums">{post.views.toLocaleString()} views</span>
      </div>
    </article>
  );
}
