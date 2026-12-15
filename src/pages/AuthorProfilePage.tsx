import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Calendar, PenSquare } from 'lucide-react';
import { getApiError, usersApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatDate, type AuthorProfile, type Post } from '../types/blog';
import { Avatar } from '../components/Avatar';
import { PostCard } from '../components/PostCard';

export function AuthorProfilePage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [profile, setProfile] = useState<AuthorProfile | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!id) return;
      setLoading(true);
      setError(null);
      try {
        const res = await usersApi.getProfile(id);
        if (!active) return;
        setProfile(res.profile);
        setPosts(res.posts);
      } catch (err) {
        if (active) setError(getApiError(err, 'Author profile not found.'));
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-24 text-center text-sm text-[#6B6A66]">
        Loading author profile...
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-24 text-center">
        <h1 className="font-serif text-3xl font-medium text-[#0F0F0E]">Profile not found</h1>
        <p className="mt-2 text-sm text-[#6B6A66]">{error}</p>
        <Link
          to="/explore"
          className="mt-6 inline-flex px-4 py-2 text-sm font-medium text-white bg-[#1E3A8A] rounded-lg"
        >
          Browse Articles
        </Link>
      </div>
    );
  }

  const isSelf = user?.id === profile.id;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
      <header className="pb-10 border-b border-[#E5E5E3] flex flex-col sm:flex-row sm:items-start justify-between gap-6">
        <div className="flex items-start gap-5">
          <Avatar name={profile.username} src={profile.profileImage} size="lg" />
          <div>
            <p className="text-xs font-medium uppercase tracking-widest text-[#6B6A66] capitalize">
              {profile.role}
            </p>
            <h1 className="mt-1 font-serif text-3xl sm:text-4xl font-medium text-[#0F0F0E]">
              {profile.username}
            </h1>
            <p className="mt-2.5 text-sm sm:text-base leading-relaxed text-[#6B6A66] max-w-xl">
              {profile.bio || 'Independent contributor on Blogify.'}
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#6B6A66] tabular-nums">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5" />
                Joined {formatDate(profile.createdAt)}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {profile.totalPosts} published {profile.totalPosts === 1 ? 'article' : 'articles'}
              </span>
              <span aria-hidden="true">·</span>
              <span>{profile.totalViews.toLocaleString()} total reads</span>
            </div>
          </div>
        </div>

        {isSelf && (
          <div className="flex items-center gap-2.5 shrink-0">
            <Link
              to="/dashboard?tab=profile"
              className="px-4 py-2 text-sm font-medium text-[#0F0F0E] border border-[#E5E5E3] rounded-lg hover:bg-[#F8F8F7] transition-colors whitespace-nowrap"
            >
              Edit Profile
            </Link>
            {(user.role === 'author' || user.role === 'admin') && (
              <Link
                to="/create"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#1E3A8A] hover:bg-[#172E6E] rounded-lg transition-colors whitespace-nowrap"
              >
                <PenSquare className="w-4 h-4" />
                Write
              </Link>
            )}
          </div>
        )}
      </header>

      <section className="mt-10">
        <h2 className="font-serif text-2xl font-medium text-[#0F0F0E] mb-2">
          Published Articles
        </h2>

        {posts.length === 0 ? (
          <p className="py-12 text-sm text-[#6B6A66]">
            {profile.username} has not published any articles yet.
          </p>
        ) : (
          <div>
            {posts.map((post) => (
              <PostCard key={post.id} post={post} variant="row" />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
