import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Search, X } from 'lucide-react';
import { postsApi } from '../services/api';
import { BLOG_CATEGORIES, type Post, type TagMeta } from '../types/blog';
import { PostCard } from '../components/PostCard';

export function ExplorePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const category = searchParams.get('category') || '';
  const tag = searchParams.get('tag') || '';
  const q = searchParams.get('q') || '';
  const sort = (searchParams.get('sort') as 'newest' | 'oldest' | 'popular') || 'newest';
  const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);

  const [queryInput, setQueryInput] = useState(q);
  const [posts, setPosts] = useState<Post[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [trendingTags, setTrendingTags] = useState<TagMeta[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setQueryInput(q);
  }, [q]);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const [res, meta] = await Promise.all([
          postsApi.list({
            q: q || undefined,
            category: category || undefined,
            tag: tag || undefined,
            sort,
            page,
            limit: 6,
          }),
          postsApi.meta(),
        ]);
        if (!active) return;
        setPosts(res.posts);
        setTotal(res.total);
        setTotalPages(res.totalPages);
        setTrendingTags(meta.trendingTags);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [category, tag, q, sort, page]);

  function updateParam(updates: Record<string, string | null>) {
    const next = new URLSearchParams(searchParams);
    for (const [key, val] of Object.entries(updates)) {
      if (!val) next.delete(key);
      else next.set(key, val);
    }
    if (!('page' in updates)) {
      next.delete('page');
    }
    setSearchParams(next);
  }

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    updateParam({ q: queryInput.trim() || null });
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
      <header className="pb-8 border-b border-[#E5E5E3] flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div>
          <p className="text-xs font-medium uppercase tracking-widest text-[#6B6A66]">Archive</p>
          <h1 className="mt-2 font-serif text-3xl sm:text-4xl font-medium text-[#0F0F0E]">
            Explore Articles
          </h1>
          <p className="mt-2 text-sm text-[#6B6A66] tabular-nums">
            Showing {posts.length} of {total} published {total === 1 ? 'story' : 'stories'}
            {category ? ` in ${category}` : ''}
            {tag ? ` tagged #${tag}` : ''}
          </p>
        </div>

        <form onSubmit={handleSearch} className="w-full lg:w-[360px] flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#6B6A66] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={queryInput}
              onChange={(e) => setQueryInput(e.target.value)}
              placeholder="Filter by keyword or title..."
              className="w-full pl-10 pr-3 py-2.5 text-sm bg-[#F8F8F7] border border-[#E5E5E3] rounded-lg text-[#0F0F0E] focus:bg-white focus:outline-none focus:border-[#1E3A8A]"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2.5 text-sm font-medium text-white bg-[#1E3A8A] hover:bg-[#172E6E] rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            Search
          </button>
        </form>
      </header>

      {/* Filter & Sort Controls */}
      <div className="py-6 border-b border-[#E5E5E3] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Category filter">
          <button
            type="button"
            onClick={() => updateParam({ category: null })}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              !category
                ? 'bg-[#0F0F0E] text-white'
                : 'text-[#6B6A66] hover:text-[#0F0F0E] hover:bg-[#F8F8F7]'
            }`}
          >
            All Categories
          </button>
          {BLOG_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => updateParam({ category: category === cat ? null : cat })}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                category === cat
                  ? 'bg-[#0F0F0E] text-white'
                  : 'text-[#6B6A66] hover:text-[#0F0F0E] hover:bg-[#F8F8F7]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#F8F8F7] border border-[#E5E5E3] rounded-lg self-start md:self-auto shrink-0">
          {(['newest', 'popular', 'oldest'] as const).map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => updateParam({ sort: option })}
              className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize transition-colors whitespace-nowrap ${
                sort === option
                  ? 'bg-white text-[#0F0F0E] shadow-xs'
                  : 'text-[#6B6A66] hover:text-[#0F0F0E]'
              }`}
            >
              {option}
            </button>
          ))}
        </div>
      </div>

      {/* Active filters bar */}
      {(q || tag || category) && (
        <div className="pt-4 flex flex-wrap items-center gap-4 text-xs text-[#6B6A66]">
          <span>Active filters:</span>
          {category && (
            <button
              type="button"
              onClick={() => updateParam({ category: null })}
              className="inline-flex items-center gap-1 text-[#0F0F0E] hover:text-[#991B1B]"
            >
              Category: {category} <X className="w-3.5 h-3.5" />
            </button>
          )}
          {tag && (
            <button
              type="button"
              onClick={() => updateParam({ tag: null })}
              className="inline-flex items-center gap-1 text-[#0F0F0E] hover:text-[#991B1B]"
            >
              Tag: #{tag} <X className="w-3.5 h-3.5" />
            </button>
          )}
          {q && (
            <button
              type="button"
              onClick={() => updateParam({ q: null })}
              className="inline-flex items-center gap-1 text-[#0F0F0E] hover:text-[#991B1B]"
            >
              Query: &ldquo;{q}&rdquo; <X className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setSearchParams({})}
            className="text-[#1E3A8A] font-medium hover:underline underline-offset-4"
          >
            Clear all
          </button>
        </div>
      )}

      {/* Results Grid */}
      {loading ? (
        <div className="py-20 text-center text-sm text-[#6B6A66]">Loading archive...</div>
      ) : posts.length === 0 ? (
        <div className="py-20 text-center">
          <h2 className="font-serif text-2xl font-medium text-[#0F0F0E]">No matching articles</h2>
          <p className="mt-2 text-sm text-[#6B6A66]">
            Try broadening your search terms or clearing the active category and tag filters.
          </p>
          <button
            type="button"
            onClick={() => setSearchParams({})}
            className="mt-5 px-4 py-2 text-sm font-medium text-white bg-[#1E3A8A] rounded-lg"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-12">
          {posts.map((post) => (
            <PostCard key={post.id} post={post} variant="grid" />
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <nav
          aria-label="Pagination"
          className="mt-14 pt-8 border-t border-[#E5E5E3] flex items-center justify-between"
        >
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => updateParam({ page: String(page - 1) })}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-[#0F0F0E] border border-[#E5E5E3] rounded-lg hover:bg-[#F8F8F7] disabled:opacity-40 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
            Previous
          </button>

          <span className="text-sm text-[#6B6A66] tabular-nums">
            Page {page} of {totalPages}
          </span>

          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => updateParam({ page: String(page + 1) })}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-[#0F0F0E] border border-[#E5E5E3] rounded-lg hover:bg-[#F8F8F7] disabled:opacity-40 transition-colors"
          >
            Next
            <ChevronRight className="w-4 h-4" />
          </button>
        </nav>
      )}

      {/* Tag Index */}
      {trendingTags.length > 0 && (
        <section className="mt-16 pt-8 border-t border-[#E5E5E3]">
          <h2 className="text-xs font-semibold uppercase tracking-widest text-[#6B6A66] mb-4">
            Browse by Tag
          </h2>
          <div className="flex flex-wrap gap-x-5 gap-y-2.5">
            {trendingTags.map((t) => (
              <button
                key={t.tag}
                type="button"
                onClick={() => updateParam({ tag: tag === t.tag ? null : t.tag })}
                className={`text-sm transition-colors ${
                  tag === t.tag
                    ? 'font-semibold text-[#1E3A8A] underline underline-offset-4'
                    : 'text-[#292826] hover:text-[#1E3A8A]'
                }`}
              >
                #{t.tag} <span className="text-xs text-[#6B6A66] tabular-nums">({t.count})</span>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
