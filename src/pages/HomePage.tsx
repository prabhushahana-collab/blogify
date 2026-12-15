import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Search } from 'lucide-react';
import { postsApi } from '../services/api';
import { formatDate, type CategoryMeta, type Post, type TagMeta } from '../types/blog';
import { EditorialImage } from '../components/EditorialImage';
import { Avatar } from '../components/Avatar';
import { PostCard } from '../components/PostCard';
import { NewsletterBox } from '../components/NewsletterBox';
import { useAuth } from '../context/AuthContext';

export function HomePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [featured, setFeatured] = useState<Post[]>([]);
  const [latest, setLatest] = useState<Post[]>([]);
  const [popular, setPopular] = useState<Post[]>([]);
  const [categories, setCategories] = useState<CategoryMeta[]>([]);
  const [trendingTags, setTrendingTags] = useState<TagMeta[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function loadHome() {
      setLoading(true);
      setError(null);
      try {
        const [featuredRes, latestRes, popularRes, metaRes] = await Promise.all([
          postsApi.list({ featured: true, limit: 4, sort: 'newest' }),
          postsApi.list({ limit: 8, sort: 'newest' }),
          postsApi.list({ limit: 5, sort: 'popular' }),
          postsApi.meta(),
        ]);
        if (!active) return;
        setFeatured(featuredRes.posts.length > 0 ? featuredRes.posts : latestRes.posts.slice(0, 4));
        setLatest(latestRes.posts);
        setPopular(popularRes.posts);
        setCategories(metaRes.categories);
        setTrendingTags(metaRes.trendingTags);
      } catch {
        if (active) setError('Unable to load editorial stories right now.');
      } finally {
        if (active) setLoading(false);
      }
    }
    loadHome();
    return () => {
      active = false;
    };
  }, []);

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const q = searchTerm.trim();
    if (!q) {
      navigate('/explore');
      return;
    }
    navigate(`/search?q=${encodeURIComponent(q)}`);
  }

  const leadStory = featured[0] || latest[0];
  const secondaryFeatured = (featured.length > 1 ? featured.slice(1, 4) : latest.slice(1, 4)).filter(
    (p) => p.id !== leadStory?.id
  );
  const latestFeed = latest.filter((p) => p.id !== leadStory?.id).slice(0, 6);

  return (
    <div>
      {/* Editorial Masthead & Hero Lead Story */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-10 pb-14 sm:pt-14 sm:pb-16">
        <div className="pb-8 border-b border-[#E5E5E3] flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs font-medium uppercase tracking-widest text-[#6B6A66]">
              Independent Editorial Publication
            </p>
            <h1 className="mt-2 font-serif text-3xl sm:text-5xl font-medium tracking-tight text-[#0F0F0E] leading-[1.12]">
              Share Your Stories, Inspire the World.
            </h1>
          </div>

          <form
            onSubmit={handleSearchSubmit}
            className="w-full lg:w-[360px] flex items-center gap-2 shrink-0"
            role="search"
          >
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#6B6A66] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search essays, topics, tags..."
                aria-label="Search articles"
                className="w-full pl-10 pr-3 py-2.5 text-sm bg-[#F8F8F7] border border-[#E5E5E3] rounded-lg text-[#0F0F0E] placeholder:text-[#6B6A66] focus:bg-white focus:outline-none focus:border-[#1E3A8A] focus:ring-2 focus:ring-[#1E3A8A]/15"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2.5 text-sm font-medium text-[#0F0F0E] border border-[#E5E5E3] rounded-lg hover:bg-[#F8F8F7] transition-colors whitespace-nowrap shrink-0"
            >
              Search
            </button>
          </form>
        </div>

        {loading ? (
          <div className="py-20 text-center text-sm text-[#6B6A66]">Loading latest edition...</div>
        ) : error ? (
          <div className="py-16 text-center text-sm text-[#991B1B]">{error}</div>
        ) : leadStory ? (
          /* Tier 1: Lead Story (2-column balanced stretch split) */
          <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            <Link
              to={`/post/${leadStory.slug}`}
              className="group lg:col-span-7 block overflow-hidden rounded-xl"
            >
              <EditorialImage
                src={leadStory.coverImage}
                alt={leadStory.title}
                categoryLabel={leadStory.category}
                aspectClass="aspect-[16/10] lg:aspect-auto lg:h-full min-h-[300px]"
                className="rounded-xl"
              />
            </Link>

            <div className="lg:col-span-5 flex flex-col justify-between py-1">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B6A66]">
                  <Link
                    to={`/explore?category=${encodeURIComponent(leadStory.category)}`}
                    className="font-semibold text-[#1E3A8A] hover:underline underline-offset-4"
                  >
                    {leadStory.category}
                  </Link>
                  <span aria-hidden="true">·</span>
                  <span>Featured Essay</span>
                  <span aria-hidden="true">·</span>
                  <time dateTime={leadStory.createdAt}>{formatDate(leadStory.createdAt)}</time>
                </div>

                <Link to={`/post/${leadStory.slug}`} className="group block mt-3">
                  <h2 className="font-serif text-3xl sm:text-[2.25rem] font-medium text-[#0F0F0E] group-hover:text-[#1E3A8A] transition-colors leading-[1.18]">
                    {leadStory.title}
                  </h2>
                </Link>

                <p className="mt-4 text-base leading-relaxed text-[#6B6A66]">
                  {leadStory.subtitle}
                </p>
              </div>

              <div className="mt-8 pt-6 border-t border-[#E5E5E3] flex flex-wrap items-center justify-between gap-4">
                <Link
                  to={`/author/${leadStory.author.id}`}
                  className="inline-flex items-center gap-2.5 group"
                >
                  <Avatar
                    name={leadStory.author.username}
                    src={leadStory.author.profileImage}
                    size="md"
                  />
                  <div>
                    <p className="text-sm font-medium text-[#0F0F0E] group-hover:text-[#1E3A8A] transition-colors">
                      {leadStory.author.username}
                    </p>
                    <p className="text-xs text-[#6B6A66] tabular-nums">
                      {leadStory.readingTime} min read · {leadStory.views.toLocaleString()} views
                    </p>
                  </div>
                </Link>

                <Link
                  to={`/post/${leadStory.slug}`}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#1E3A8A] hover:bg-[#172E6E] rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  Read essay
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        ) : (
          <div className="py-16 text-center">
            <p className="text-sm text-[#6B6A66]">No articles published yet.</p>
            <Link
              to={user ? '/create' : '/register'}
              className="mt-4 inline-flex items-center px-4 py-2 text-sm font-medium text-white bg-[#1E3A8A] rounded-lg"
            >
              Publish the first story
            </Link>
          </div>
        )}
      </section>

      {/* Tier 2: Featured Essays */}
      {secondaryFeatured.length > 0 && (
        <section className="border-t border-[#E5E5E3] py-14">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="flex items-baseline justify-between gap-4 mb-8">
              <div>
                <p className="text-xs font-medium uppercase tracking-widest text-[#6B6A66]">
                  Editor&apos;s Selections
                </p>
                <h2 className="mt-1 font-serif text-2xl sm:text-3xl font-medium text-[#0F0F0E]">
                  Featured Stories
                </h2>
              </div>
              <Link
                to="/explore"
                className="text-sm font-medium text-[#1E3A8A] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
              >
                Explore all
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {secondaryFeatured.map((post) => (
                <PostCard key={post.id} post={post} variant="grid" />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Tier 3: Latest Articles + Popular Stories & Trending Topics */}
      <section className="border-t border-[#E5E5E3] py-14">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-12">
          {/* Main Column: Latest Articles */}
          <div className="lg:col-span-8">
            <div className="flex items-baseline justify-between gap-4 pb-4 border-b border-[#E5E5E3]">
              <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#0F0F0E]">
                Latest Articles
              </h2>
              <Link
                to="/explore?sort=newest"
                className="text-sm font-medium text-[#1E3A8A] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
              >
                View archive
              </Link>
            </div>

            {latestFeed.length > 0 ? (
              <div>
                {latestFeed.map((post) => (
                  <PostCard key={post.id} post={post} variant="row" />
                ))}
              </div>
            ) : (
              <p className="py-10 text-sm text-[#6B6A66]">More articles coming soon.</p>
            )}
          </div>

          {/* Right Editorial Rail: Popular, Trending Topics, Categories */}
          <aside className="lg:col-span-4 space-y-12">
            {/* Popular Articles */}
            <div>
              <h3 className="font-serif text-xl font-medium text-[#0F0F0E] pb-3 border-b border-[#E5E5E3]">
                Most Read
              </h3>
              <ol className="divide-y divide-[#E5E5E3]">
                {popular.map((post, index) => (
                  <li key={post.id} className="py-4 flex items-start gap-4">
                    <span className="font-mono text-sm text-[#6B6A66] tabular-nums pt-0.5 shrink-0">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <div className="min-w-0">
                      <Link
                        to={`/post/${post.slug}`}
                        className="font-serif text-base font-medium text-[#0F0F0E] hover:text-[#1E3A8A] transition-colors leading-snug block"
                      >
                        {post.title}
                      </Link>
                      <p className="mt-1 text-xs text-[#6B6A66] tabular-nums">
                        {post.author.username} · {post.views.toLocaleString()} views
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            {/* Trending Topics (clean unboxed interactive links) */}
            {trendingTags.length > 0 && (
              <div>
                <h3 className="font-serif text-xl font-medium text-[#0F0F0E] pb-3 border-b border-[#E5E5E3]">
                  Trending Topics
                </h3>
                <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2.5">
                  {trendingTags.map((item) => (
                    <Link
                      key={item.tag}
                      to={`/explore?tag=${encodeURIComponent(item.tag)}`}
                      className="text-sm text-[#292826] hover:text-[#1E3A8A] underline-offset-4 hover:underline transition-colors"
                    >
                      #{item.tag}{' '}
                      <span className="text-xs text-[#6B6A66] tabular-nums">({item.count})</span>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* Category Directory */}
            <div>
              <div className="flex items-baseline justify-between pb-3 border-b border-[#E5E5E3]">
                <h3 className="font-serif text-xl font-medium text-[#0F0F0E]">Categories</h3>
                <Link
                  to="/categories"
                  className="text-xs font-medium text-[#1E3A8A] hover:underline underline-offset-4"
                >
                  All topics
                </Link>
              </div>
              <ul className="divide-y divide-[#E5E5E3]">
                {categories.map((cat) => (
                  <li key={cat.name}>
                    <Link
                      to={`/explore?category=${encodeURIComponent(cat.name)}`}
                      className="py-2.5 flex items-center justify-between text-sm text-[#292826] hover:text-[#1E3A8A] transition-colors"
                    >
                      <span>{cat.name}</span>
                      <span className="font-mono text-xs text-[#6B6A66] tabular-nums">
                        {cat.count}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Writer Invitation */}
            <div className="p-6 bg-[#F8F8F7] border border-[#E5E5E3] rounded-xl">
              <h3 className="font-serif text-lg font-medium text-[#0F0F0E]">
                Publish your perspective
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#6B6A66]">
                Draft essays in our distraction-free editor, save works in progress, and reach
                readers who value depth.
              </p>
              <Link
                to={user ? '/create' : '/register'}
                className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-[#1E3A8A] hover:underline underline-offset-4"
              >
                {user ? 'Open the editor' : 'Create an author account'}
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </aside>
        </div>
      </section>

      {/* Newsletter Subscription */}
      <NewsletterBox />
    </div>
  );
}
