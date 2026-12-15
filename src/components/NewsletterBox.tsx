import React, { useState } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { getApiError, newsletterApi } from '../services/api';

export function NewsletterBox() {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await newsletterApi.subscribe(email.trim());
      setFeedback({ type: 'success', text: res.message });
      if (!res.alreadySubscribed) {
        setEmail('');
      }
    } catch (err) {
      setFeedback({ type: 'error', text: getApiError(err, 'Unable to subscribe right now.') });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="border-y border-[#E5E5E3] bg-[#F8F8F7] py-14 sm:py-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-6">
          <p className="text-xs font-medium uppercase tracking-widest text-[#6B6A66]">
            Weekly Editorial Digest
          </p>
          <h2 className="mt-2 font-serif text-2xl sm:text-3xl font-medium text-[#0F0F0E]">
            The week&apos;s finest essays, delivered every Sunday morning.
          </h2>
          <p className="mt-2.5 text-sm sm:text-[15px] leading-relaxed text-[#6B6A66] max-w-xl">
            Curated writing on software architecture, science, design, and independent craft. No
            algorithms, no clutter—just thoughtful reading.
          </p>
        </div>

        <div className="lg:col-span-6">
          <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
            <label htmlFor="newsletter-email" className="sr-only">
              Email address
            </label>
            <input
              id="newsletter-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="reader@domain.com"
              className="flex-1 px-4 py-3 text-sm bg-white border border-[#E5E5E3] rounded-lg text-[#0F0F0E] placeholder:text-[#6B6A66]/70 focus:outline-none focus:border-[#1E3A8A] focus:ring-2 focus:ring-[#1E3A8A]/15"
            />
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-medium text-white bg-[#1E3A8A] hover:bg-[#172E6E] rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              {submitting ? 'Subscribing...' : 'Subscribe'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {feedback && (
            <p
              role="status"
              className={`mt-3 text-xs flex items-center gap-1.5 ${
                feedback.type === 'success' ? 'text-[#14532D]' : 'text-[#991B1B]'
              }`}
            >
              {feedback.type === 'success' && <Check className="w-3.5 h-3.5 shrink-0" />}
              <span>{feedback.text}</span>
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
