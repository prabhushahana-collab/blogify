import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { postsApi } from '../services/api';
import { formatDate, type BlogCategory, type CategoryMeta, type Post } from '../types/blog';

const CATEGORY_DESCRIPTIONS: Record<BlogCategory, string> = {
  Technology: 'Quiet software, computing history, human-centered interfaces, and digital systems.',
  Education: 'Self-directed study, pedagogy, mentorship, and frameworks for lasting mastery.',
  Programming: 'Backend architecture, clean APIs, databases, testing discipline, and software craft.',
  Lifestyle: 'Studio rituals, mindful routines, material culture, and sustainable creative rhythms.',
  Travel: 'Slow reportage, urban observation, architecture, and documentary essays from abroad.',
  Business: 'Independent publishing, sustainable strategy, leadership, and durable organizations.',
  Science: 'Optics, physics, instrumentation, materials research, and scientific inquiry.',
  'Personal Development': 'Writing to think, clarity of judgment, commonplace books, and daily craft.',
};

export function CategoriesPage() {
  const [categories, setCategories] = useState<CategoryMeta[]>([]);
  const [postsByCat, setPostsByCat] = useState<Record<string, Post[]>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const [meta, allPosts] = await Promise.all([
          postsApi.meta(),
          postsApi.list({ limit: 50, sort: 'newest' }),
        ]);
        if (!active) return;
        setCategories(meta.categories);
        const grouped: Record<string, Post[]> = {};
        for (const post of allPosts.posts) {
          if (!grouped[post.category]) grouped[post.category] = [];
          grouped[post.category].push(post);
        }
        setPostsByCat(grouped);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
      <header className="pb-10 border-b border-[#E5E5E3] max-w-2xl">
        <p className="text-xs font-medium uppercase tracking-widest text-[#6B6A66]">
          Editorial Index
        </p>
        <h1 className="mt-2 font-serif text-3xl sm:text-5xl font-medium text-[#0F0F0E]">
          Categories &amp; Desks
        </h1>
        <p className="mt-3 text-base leading-relaxed text-[#6B6A66]">
          Browse our eight editorial departments—from software engineering and scientific inquiry to
          slow travel and personal clarity.
        </p>
      </header>

      {loading ? (
        <div className="py-20 text-center text-sm text-[#6B6A66]">Loading categories...</div>
      ) : (
        <div className="divide-y divide-[#E5E5E3]">
          {categories.map((cat, idx) => {
            const items = (postsByCat[cat.name] || []).slice(0, 3);
            return (
              <section
                key={cat.name}
                className="py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
              >
                <div className="lg:col-span-5">
                  <p className="font-mono text-xs text-[#6B6A66] tabular-nums">
                    {String(idx + 1).padStart(2, '0')} · {cat.count}{' '}
                    {cat.count === 1 ? 'article' : 'articles'}
                  </p>
                  <h2 className="mt-1.5 font-serif text-2xl sm:text-3xl font-medium text-[#0F0F0E]">
                    <Link
                      to={`/explore?category=${encodeURIComponent(cat.name)}`}
                      className="hover:text-[#1E3A8A] transition-colors"
                    >
                      {cat.name}
                    </Link>
                  </h2>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#6B6A66]">
                    {CATEGORY_DESCRIPTIONS[cat.name]}
                  </p>
                  <Link
                    to={`/explore?category=${encodeURIComponent(cat.name)}`}
                    className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-[#1E3A8A] hover:underline underline-offset-4"
                  >
                    Browse {cat.name}
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>

                <div className="lg:col-span-7">
                  {items.length > 0 ? (
                    <ul className="divide-y divide-[#E5E5E3] border-t lg:border-t-0 border-[#E5E5E3]">
                      {items.map((post) => (
                        <li key={post.id} className="py-4 first:pt-0">
                          <Link
                            to={`/post/${post.slug}`}
                            className="font-serif text-lg font-medium text-[#0F0F0E] hover:text-[#1E3A8A] transition-colors block"
                          >
                            {post.title}
                          </Link>
                          <p className="mt-1 text-xs text-[#6B6A66] tabular-nums">
                            {post.author.username} · {formatDate(post.createdAt)} ·{' '}
                            {post.readingTime} min read
                          </p>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-[#6B6A66]">
                      No stories published in {cat.name} yet.
                    </p>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
