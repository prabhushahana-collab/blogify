import React, { useRef, useState } from 'react';
import {
  Bold,
  Code,
  Eye,
  Heading2,
  Heading3,
  Image as ImageIcon,
  Italic,
  Link2,
  List,
  ListOrdered,
  PenLine,
  Quote,
} from 'lucide-react';
import {
  BLOG_CATEGORIES,
  EDITORIAL_COVER_PRESETS,
  type BlogCategory,
  type PostStatus,
} from '../types/blog';
import { RichContent } from './RichContent';
import { EditorialImage } from './EditorialImage';

export interface BlogEditorValues {
  title: string;
  subtitle: string;
  content: string;
  coverImage: string;
  category: BlogCategory;
  tags: string[];
  status: PostStatus;
}

interface BlogEditorFormProps {
  initialValues?: Partial<BlogEditorValues>;
  mode: 'create' | 'edit';
  submitting: boolean;
  error: string | null;
  onSubmit: (values: BlogEditorValues) => Promise<void>;
  onDelete?: () => void;
}

export function BlogEditorForm({
  initialValues,
  mode,
  submitting,
  error,
  onSubmit,
  onDelete,
}: BlogEditorFormProps) {
  const [title, setTitle] = useState(initialValues?.title || '');
  const [subtitle, setSubtitle] = useState(initialValues?.subtitle || '');
  const [content, setContent] = useState(initialValues?.content || '');
  const [coverImage, setCoverImage] = useState(
    initialValues?.coverImage ?? EDITORIAL_COVER_PRESETS[0].url
  );
  const [category, setCategory] = useState<BlogCategory>(initialValues?.category || 'Technology');
  const [tagsInput, setTagsInput] = useState((initialValues?.tags || []).join(', '));
  const [tab, setTab] = useState<'write' | 'preview'>('write');

  // Inline insert helper states (avoiding window.prompt)
  const [insertPanel, setInsertPanel] = useState<'link' | 'image' | null>(null);
  const [insertText, setInsertText] = useState('');
  const [insertUrl, setInsertUrl] = useState('');

  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const wordCount = content
    .replace(/[#*_`>\-\[\]()]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  const readingTime = Math.max(1, Math.ceil(wordCount / 220));

  function wrapSelection(prefix: string, suffix = '', placeholder = 'text') {
    const el = textareaRef.current;
    if (!el) {
      setContent((prev) => `${prev}${prefix}${placeholder}${suffix}`);
      return;
    }
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = content.slice(start, end) || placeholder;
    const next = content.slice(0, start) + prefix + selected + suffix + content.slice(end);
    setContent(next);
    requestAnimationFrame(() => {
      el.focus();
      const cursorStart = start + prefix.length;
      el.setSelectionRange(cursorStart, cursorStart + selected.length);
    });
  }

  function insertLinePrefix(prefix: string, placeholder: string) {
    const el = textareaRef.current;
    if (!el) {
      setContent((prev) => `${prev}\n${prefix}${placeholder}`);
      return;
    }
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = content.slice(start, end) || placeholder;
    const needsLeadingNewline = start > 0 && content[start - 1] !== '\n';
    const snippet = `${needsLeadingNewline ? '\n\n' : ''}${prefix}${selected}`;
    const next = content.slice(0, start) + snippet + content.slice(end);
    setContent(next);
    requestAnimationFrame(() => {
      el.focus();
      const cursor = start + snippet.length;
      el.setSelectionRange(cursor, cursor);
    });
  }

  function handleInsertInline(e: React.FormEvent) {
    e.preventDefault();
    const url = insertUrl.trim();
    if (!url) return;
    if (insertPanel === 'link') {
      const label = insertText.trim() || 'Reference link';
      wrapSelection(`[${label}](`, ')', url);
    } else if (insertPanel === 'image') {
      const alt = insertText.trim() || 'Figure illustration';
      insertLinePrefix('', `![${alt}](${url})\n`);
    }
    setInsertPanel(null);
    setInsertText('');
    setInsertUrl('');
  }

  async function triggerSave(status: PostStatus) {
    const tags = tagsInput
      .split(',')
      .map((t) => t.trim().replace(/^#/, '').toLowerCase())
      .filter(Boolean);

    await onSubmit({
      title: title.trim(),
      subtitle: subtitle.trim(),
      content: content.trim(),
      coverImage: coverImage.trim(),
      category,
      tags,
      status,
    });
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
      {/* Top Action Bar */}
      <div className="pb-6 border-b border-[#E5E5E3] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-widest text-[#6B6A66]">
            {mode === 'create' ? 'New Story' : 'Edit Story'}
          </p>
          <h1 className="mt-1 font-serif text-2xl sm:text-3xl font-medium text-[#0F0F0E]">
            {mode === 'create' ? 'Compose an Article' : 'Update Article'}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {mode === 'edit' && onDelete && (
            <button
              type="button"
              onClick={onDelete}
              disabled={submitting}
              className="px-3.5 py-2 text-sm font-medium text-[#991B1B] border border-[#E5E5E3] rounded-lg hover:bg-[#FEF2F2] transition-colors whitespace-nowrap"
            >
              Delete
            </button>
          )}
          <button
            type="button"
            disabled={submitting}
            onClick={() => triggerSave('draft')}
            className="px-4 py-2 text-sm font-medium text-[#0F0F0E] border border-[#E5E5E3] bg-white hover:bg-[#F8F8F7] rounded-lg transition-colors whitespace-nowrap disabled:opacity-50"
          >
            Save as Draft
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={() => triggerSave('published')}
            className="px-5 py-2 text-sm font-medium text-white bg-[#1E3A8A] hover:bg-[#172E6E] rounded-lg transition-colors whitespace-nowrap disabled:opacity-50"
          >
            {submitting ? 'Saving...' : mode === 'create' ? 'Publish Story' : 'Publish Update'}
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-6 p-3.5 text-sm text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-lg"
        >
          {error}
        </div>
      )}

      {/* Mode Switcher + Live Metrics */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex items-center gap-1 p-1 bg-[#F8F8F7] border border-[#E5E5E3] rounded-lg">
          <button
            type="button"
            onClick={() => setTab('write')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors ${
              tab === 'write'
                ? 'bg-white text-[#0F0F0E] shadow-xs'
                : 'text-[#6B6A66] hover:text-[#0F0F0E]'
            }`}
          >
            <PenLine className="w-3.5 h-3.5" />
            Write
          </button>
          <button
            type="button"
            onClick={() => setTab('preview')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors ${
              tab === 'preview'
                ? 'bg-white text-[#0F0F0E] shadow-xs'
                : 'text-[#6B6A66] hover:text-[#0F0F0E]'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            Preview
          </button>
        </div>

        <p className="text-xs text-[#6B6A66] tabular-nums">
          {wordCount} {wordCount === 1 ? 'word' : 'words'} · {readingTime} min read
        </p>
      </div>

      {tab === 'write' ? (
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left 8 Columns: Title, Subtitle, Rich Toolbar & Writing Canvas */}
          <div className="lg:col-span-8 space-y-5">
            <div>
              <label htmlFor="post-title" className="sr-only">
                Article title
              </label>
              <input
                id="post-title"
                type="text"
                required
                maxLength={180}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Article headline..."
                className="w-full px-0 py-2 font-serif text-3xl sm:text-4xl font-medium text-[#0F0F0E] placeholder:text-[#6B6A66]/50 border-0 border-b border-[#E5E5E3] focus:outline-none focus:border-[#1E3A8A] bg-transparent"
              />
            </div>

            <div>
              <label htmlFor="post-subtitle" className="sr-only">
                Article subtitle
              </label>
              <input
                id="post-subtitle"
                type="text"
                maxLength={320}
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="A concise deck summarizing your story..."
                className="w-full px-0 py-2 text-base sm:text-lg text-[#292826] placeholder:text-[#6B6A66]/60 border-0 border-b border-[#E5E5E3] focus:outline-none focus:border-[#1E3A8A] bg-transparent"
              />
            </div>

            {/* Rich Formatting Toolbar */}
            <div className="border border-[#E5E5E3] rounded-xl overflow-hidden bg-white">
              <div
                className="flex flex-wrap items-center gap-1 px-3 py-2 bg-[#F8F8F7] border-b border-[#E5E5E3]"
                role="toolbar"
                aria-label="Formatting tools"
              >
                <button
                  type="button"
                  onClick={() => wrapSelection('**', '**', 'bold text')}
                  className="p-2 text-[#292826] hover:bg-white rounded transition-colors"
                  title="Bold"
                  aria-label="Bold"
                >
                  <Bold className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => wrapSelection('*', '*', 'italic text')}
                  className="p-2 text-[#292826] hover:bg-white rounded transition-colors"
                  title="Italic"
                  aria-label="Italic"
                >
                  <Italic className="w-4 h-4" />
                </button>
                <div className="w-px h-5 bg-[#E5E5E3] mx-1" aria-hidden="true" />
                <button
                  type="button"
                  onClick={() => insertLinePrefix('## ', 'Section Heading')}
                  className="p-2 text-[#292826] hover:bg-white rounded transition-colors"
                  title="Heading 2"
                  aria-label="Heading 2"
                >
                  <Heading2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => insertLinePrefix('### ', 'Subheading')}
                  className="p-2 text-[#292826] hover:bg-white rounded transition-colors"
                  title="Heading 3"
                  aria-label="Heading 3"
                >
                  <Heading3 className="w-4 h-4" />
                </button>
                <div className="w-px h-5 bg-[#E5E5E3] mx-1" aria-hidden="true" />
                <button
                  type="button"
                  onClick={() => insertLinePrefix('- ', 'List item')}
                  className="p-2 text-[#292826] hover:bg-white rounded transition-colors"
                  title="Bullet List"
                  aria-label="Bullet List"
                >
                  <List className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => insertLinePrefix('1. ', 'Numbered item')}
                  className="p-2 text-[#292826] hover:bg-white rounded transition-colors"
                  title="Numbered List"
                  aria-label="Numbered List"
                >
                  <ListOrdered className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => insertLinePrefix('> ', 'Editorial pull quote')}
                  className="p-2 text-[#292826] hover:bg-white rounded transition-colors"
                  title="Blockquote"
                  aria-label="Blockquote"
                >
                  <Quote className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => wrapSelection('`', '`', 'code')}
                  className="p-2 text-[#292826] hover:bg-white rounded transition-colors"
                  title="Inline Code"
                  aria-label="Inline Code"
                >
                  <Code className="w-4 h-4" />
                </button>
                <div className="w-px h-5 bg-[#E5E5E3] mx-1" aria-hidden="true" />
                <button
                  type="button"
                  onClick={() => {
                    setInsertPanel(insertPanel === 'link' ? null : 'link');
                    setInsertText('');
                    setInsertUrl('');
                  }}
                  className={`p-2 rounded transition-colors ${
                    insertPanel === 'link'
                      ? 'bg-[#1E3A8A] text-white'
                      : 'text-[#292826] hover:bg-white'
                  }`}
                  title="Insert Link"
                  aria-label="Insert Link"
                >
                  <Link2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setInsertPanel(insertPanel === 'image' ? null : 'image');
                    setInsertText('');
                    setInsertUrl('');
                  }}
                  className={`p-2 rounded transition-colors ${
                    insertPanel === 'image'
                      ? 'bg-[#1E3A8A] text-white'
                      : 'text-[#292826] hover:bg-white'
                  }`}
                  title="Insert Image"
                  aria-label="Insert Image"
                >
                  <ImageIcon className="w-4 h-4" />
                </button>
              </div>

              {/* Inline Link / Image Insertion Drawer */}
              {insertPanel && (
                <form
                  onSubmit={handleInsertInline}
                  className="px-4 py-3 bg-[#F8F8F7]/60 border-b border-[#E5E5E3] flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center"
                >
                  <input
                    type="text"
                    value={insertText}
                    onChange={(e) => setInsertText(e.target.value)}
                    placeholder={insertPanel === 'link' ? 'Link label' : 'Image caption / alt'}
                    className="px-3 py-1.5 text-xs bg-white border border-[#E5E5E3] rounded-md flex-1"
                  />
                  <input
                    type="url"
                    required
                    value={insertUrl}
                    onChange={(e) => setInsertUrl(e.target.value)}
                    placeholder={
                      insertPanel === 'link' ? 'https://example.com' : 'https://.../image.jpg'
                    }
                    className="px-3 py-1.5 text-xs bg-white border border-[#E5E5E3] rounded-md flex-1"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="submit"
                      className="px-3 py-1.5 text-xs font-medium text-white bg-[#1E3A8A] rounded-md whitespace-nowrap"
                    >
                      Insert
                    </button>
                    <button
                      type="button"
                      onClick={() => setInsertPanel(null)}
                      className="px-2 py-1.5 text-xs text-[#6B6A66]"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}

              <textarea
                ref={textareaRef}
                rows={18}
                required
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Begin writing your story... Supports headings (##), bold (**text**), italics (*text*), lists, quotes (>), code blocks, links, and embedded images."
                className="w-full p-5 text-[15px] leading-[1.75] text-[#0F0F0E] placeholder:text-[#6B6A66]/60 focus:outline-none resize-y min-h-[380px]"
              />
            </div>
          </div>

          {/* Right 4 Columns: Metadata & Cover Image */}
          <aside className="lg:col-span-4 space-y-6">
            <div className="p-5 bg-[#F8F8F7] border border-[#E5E5E3] rounded-xl space-y-5">
              <h2 className="font-serif text-lg font-medium text-[#0F0F0E]">Story Settings</h2>

              <div>
                <label htmlFor="post-category" className="block text-xs font-semibold text-[#0F0F0E] mb-1.5">
                  Category
                </label>
                <select
                  id="post-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as BlogCategory)}
                  className="w-full px-3 py-2 text-sm bg-white border border-[#E5E5E3] rounded-lg text-[#0F0F0E] focus:outline-none focus:border-[#1E3A8A]"
                >
                  {BLOG_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="post-tags" className="block text-xs font-semibold text-[#0F0F0E] mb-1.5">
                  Tags (comma-separated)
                </label>
                <input
                  id="post-tags"
                  type="text"
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                  placeholder="design, architecture, craft"
                  className="w-full px-3 py-2 text-sm bg-white border border-[#E5E5E3] rounded-lg text-[#0F0F0E] focus:outline-none focus:border-[#1E3A8A]"
                />
                <p className="mt-1 text-[11px] text-[#6B6A66]">Up to 8 tags for discovery.</p>
              </div>

              <div>
                <label htmlFor="post-cover" className="block text-xs font-semibold text-[#0F0F0E] mb-1.5">
                  Cover Image URL
                </label>
                <input
                  id="post-cover"
                  type="text"
                  value={coverImage}
                  onChange={(e) => setCoverImage(e.target.value)}
                  placeholder="https://... or select below"
                  className="w-full px-3 py-2 text-sm bg-white border border-[#E5E5E3] rounded-lg text-[#0F0F0E] focus:outline-none focus:border-[#1E3A8A]"
                />

                <p className="mt-3 mb-2 text-[11px] font-medium text-[#6B6A66]">
                  Or choose an editorial cover
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {EDITORIAL_COVER_PRESETS.map((preset) => (
                    <button
                      key={preset.url}
                      type="button"
                      onClick={() => setCoverImage(preset.url)}
                      className={`overflow-hidden rounded-md border transition-all ${
                        coverImage === preset.url
                          ? 'border-[#1E3A8A] ring-2 ring-[#1E3A8A]/25'
                          : 'border-[#E5E5E3] opacity-80 hover:opacity-100'
                      }`}
                      title={preset.label}
                    >
                      <img
                        src={preset.url}
                        alt={preset.label}
                        className="w-full aspect-[4/3] object-cover"
                      />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </aside>
        </div>
      ) : (
        /* Live Editorial Preview Mode */
        <div className="mt-8 max-w-3xl mx-auto py-8 px-4 sm:px-8 border border-[#E5E5E3] rounded-xl bg-white">
          <div className="flex items-center gap-2 text-xs text-[#6B6A66]">
            <span className="font-semibold text-[#1E3A8A]">{category}</span>
            <span aria-hidden="true">·</span>
            <span>Preview</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{readingTime} min read</span>
          </div>
          <h2 className="mt-3 font-serif text-3xl sm:text-4xl font-medium text-[#0F0F0E]">
            {title || 'Untitled Article'}
          </h2>
          {subtitle && <p className="mt-3 text-lg text-[#6B6A66]">{subtitle}</p>}
          {coverImage && (
            <div className="mt-6">
              <EditorialImage
                src={coverImage}
                alt={title || 'Cover preview'}
                categoryLabel={category}
                aspectClass="aspect-[16/9]"
                className="rounded-lg"
              />
            </div>
          )}
          <div className="mt-8">
            {content.trim() ? (
              <RichContent content={content} enableDropCap />
            ) : (
              <p className="text-sm italic text-[#6B6A66]">
                Switch back to Write mode to start drafting your essay.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
