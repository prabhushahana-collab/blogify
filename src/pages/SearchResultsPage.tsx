import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { postsApi } from '../services/api';
import { BLOG_CATEGORIES, type Post } from '../types/blog';
import { PostCard } from '../components/PostCard';

export function SearchResultsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get('q') || '';
  const category = searchParams.get('category') || '';
  const sort = (searchParams.get('sort') as 'newest' | 'oldest' | 'popular') || 'newest';
  const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);

  const [input, setInput] = useState(query);
  const [posts, setPosts] = useState<Post[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setInput(query);
  }, [query]);

  useEffect(() => {
    let active = true;
    async function runSearch() {
      setLoading(true);
      try {
        const res = await postsApi.list({
          q: query || undefined,
          category: category || undefined,
          sort,
          page,
          limit: 8,
        });
        if (!active) return;
        setPosts(res.posts);
        setTotal(res.total);
        setTotalPages(res.totalPages);
      } finally {
        if (active) setLoading(false);
      }
    }
    runSearch();
    return () => {
      active = false;
    };
  }, [query, category, sort, page]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const next = new URLSearchParams(searchParams);
    if (input.trim()) next.set('q', input.trim());
    else next.delete('q');
    next.delete('page');
    setSearchParams(next);
  }

  function updateFilter(key: string, value: string | null) {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.delete('page');
    setSearchParams(next);
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
      <p className="text-xs font-medium uppercase tracking-widest text-[#6B6A66]">Archive Search</p>
      <h1 className="mt-2 font-serif text-3xl sm:text-4xl font-medium text-[#0F0F0E]">
        {query ? `Results for “${query}”` : 'Search Blogify'}
      </h1>

      <form onSubmit={handleSubmit} className="mt-6 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#6B6A66] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Search by article title, keywords, or tags..."
            className="w-full pl-11 pr-4 py-3 text-sm bg-white border border-[#E5E5E3] rounded-lg text-[#0F0F0E] focus:outline-none focus:border-[#1E3A8A] focus:ring-2 focus:ring-[#1E3A8A]/15"
          />
        </div>
        <button
          type="submit"
          className="px-6 py-3 text-sm font-medium text-white bg-[#1E3A8A] hover:bg-[#172E6E] rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          Search
        </button>
      </form>

      <div className="mt-6 pb-6 border-b border-[#E5E5E3] flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <label htmlFor="search-category" className="text-xs text-[#6B6A66]">
            Category
          </label>
          <select
            id="search-category"
            value={category}
            onChange={(e) => updateFilter('category', e.target.value || null)}
            className="px-3 py-1.5 text-xs bg-[#F8F8F7] border border-[#E5E5E3] rounded-md text-[#0F0F0E]"
          >
            <option value="">All Categories</option>
            {BLOG_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <label htmlFor="search-sort" className="text-xs text-[#6B6A66] ml-2">
            Sort
          </label>
          <select
            id="search-sort"
            value={sort}
            onChange={(e) => updateFilter('sort', e.target.value)}
            className="px-3 py-1.5 text-xs bg-[#F8F8F7] border border-[#E5E5E3] rounded-md text-[#0F0F0E]"
          >
            <option value="newest">Newest first</option>
            <option value="popular">Most popular</option>
            <option value="oldest">Oldest first</option>
          </select>
        </div>

        <p className="text-xs text-[#6B6A66] tabular-nums">
          {total} {total === 1 ? 'result' : 'results'} found
        </p>
      </div>

      {loading ? (
        <div className="py-16 text-center text-sm text-[#6B6A66]">Searching articles...</div>
      ) : posts.length === 0 ? (
        <div className="py-16 text-center">
          <p className="font-serif text-xl text-[#0F0F0E]">No articles matched your search</p>
          <p className="mt-2 text-sm text-[#6B6A66]">
            Try searching for broader terms like &ldquo;architecture&rdquo;, &ldquo;systems&rdquo;,
            or &ldquo;writing&rdquo;.
          </p>
          <Link
            to="/explore"
            className="mt-5 inline-flex px-4 py-2 text-sm font-medium text-[#1E3A8A] border border-[#E5E5E3] rounded-lg hover:bg-[#F8F8F7]"
          >
            Browse all stories
          </Link>
        </div>
      ) : (
        <div className="mt-2">
          {posts.map((post) => (
            <PostCard key={post.id} post={post} variant="row" />
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="mt-10 pt-6 border-t border-[#E5E5E3] flex items-center justify-between">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => updateFilter('page', String(page - 1))}
            className="inline-flex items-center gap-1 px-4 py-2 text-sm border border-[#E5E5E3] rounded-lg disabled:opacity-40"
          >
            <ChevronLeft className="w-4 h-4" /> Previous
          </button>
          <span className="text-sm text-[#6B6A66] tabular-nums">
            Page {page} of {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => updateFilter('page', String(page + 1))}
            className="inline-flex items-center gap-1 px-4 py-2 text-sm border border-[#E5E5E3] rounded-lg disabled:opacity-40"
          >
            Next <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
