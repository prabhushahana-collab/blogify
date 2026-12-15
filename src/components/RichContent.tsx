import React from 'react';

interface RichContentProps {
  content: string;
  enableDropCap?: boolean;
}

function isSafeHref(raw: string): string | null {
  const trimmed = raw.trim();
  if (trimmed.startsWith('/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function renderInline(text: string, keyPrefix: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  // Matches: **bold**, *italic*, `code`, [label](url)
  const tokenRegex = /(\*\*([^*]+)\*\*|\*([^*]+)\*|`([^`]+)`|\[([^\]]+)\]\(([^)]+)\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    if (match[2] !== undefined) {
      nodes.push(
        <strong key={`${keyPrefix}-b-${idx}`} className="font-semibold text-[#0F0F0E]">
          {match[2]}
        </strong>
      );
    } else if (match[3] !== undefined) {
      nodes.push(
        <em key={`${keyPrefix}-i-${idx}`} className="italic">
          {match[3]}
        </em>
      );
    } else if (match[4] !== undefined) {
      nodes.push(
        <code
          key={`${keyPrefix}-c-${idx}`}
          className="font-mono text-[0.875em] px-1.5 py-0.5 bg-[#F4F3EF] text-[#0F0F0E] rounded"
        >
          {match[4]}
        </code>
      );
    } else if (match[5] !== undefined && match[6] !== undefined) {
      const safeUrl = isSafeHref(match[6]);
      if (safeUrl) {
        const isExternal = safeUrl.startsWith('http');
        nodes.push(
          <a
            key={`${keyPrefix}-a-${idx}`}
            href={safeUrl}
            target={isExternal ? '_blank' : undefined}
            rel={isExternal ? 'noopener noreferrer' : undefined}
            className="text-[#1E3A8A] underline underline-offset-4 decoration-[#1E3A8A]/40 hover:decoration-[#1E3A8A] transition-colors"
          >
            {match[5]}
          </a>
        );
      } else {
        nodes.push(match[5]);
      }
    }

    lastIndex = tokenRegex.lastIndex;
    idx += 1;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }
  return nodes;
}

/**
 * Pure React JSX Markdown renderer.
 * Prevents XSS by never using dangerouslySetInnerHTML and validating every link/image scheme.
 */
export function RichContent({ content, enableDropCap = false }: RichContentProps) {
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const blocks: React.ReactNode[] = [];
  let i = 0;
  let firstParagraphSeen = false;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Code block ```
    if (trimmed.startsWith('```')) {
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i += 1;
      }
      i += 1;
      blocks.push(
        <pre
          key={`pre-${i}`}
          className="my-7 p-5 bg-[#F8F8F7] border border-[#E5E5E3] rounded-lg overflow-x-auto text-sm font-mono text-[#0F0F0E] leading-relaxed"
        >
          <code>{codeLines.join('\n')}</code>
        </pre>
      );
      continue;
    }

    // Standalone Markdown image: ![alt](url)
    const imgMatch = trimmed.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
    if (imgMatch) {
      const safeSrc = isSafeHref(imgMatch[2]);
      if (safeSrc) {
        blocks.push(
          <figure key={`img-${i}`} className="my-8">
            <img
              src={safeSrc}
              alt={imgMatch[1] || 'Article illustration'}
              referrerPolicy="no-referrer"
              className="w-full rounded-lg border border-[#E5E5E3] object-cover max-h-[520px]"
            />
            {imgMatch[1] && (
              <figcaption className="mt-2.5 text-xs font-serif italic text-[#6B6A66]">
                {imgMatch[1]}
              </figcaption>
            )}
          </figure>
        );
      }
      i += 1;
      continue;
    }

    // Headings
    if (trimmed.startsWith('### ')) {
      blocks.push(
        <h3
          key={`h3-${i}`}
          className="font-serif text-xl sm:text-2xl font-medium text-[#0F0F0E] mt-9 mb-3 tracking-tight"
        >
          {renderInline(trimmed.slice(4), `h3-${i}`)}
        </h3>
      );
      i += 1;
      continue;
    }
    if (trimmed.startsWith('## ')) {
      blocks.push(
        <h2
          key={`h2-${i}`}
          className="font-serif text-2xl sm:text-[1.75rem] font-medium text-[#0F0F0E] mt-11 mb-4 tracking-tight"
        >
          {renderInline(trimmed.slice(3), `h2-${i}`)}
        </h2>
      );
      i += 1;
      continue;
    }
    if (trimmed.startsWith('# ')) {
      blocks.push(
        <h2
          key={`h1-${i}`}
          className="font-serif text-3xl font-medium text-[#0F0F0E] mt-12 mb-4 tracking-tight"
        >
          {renderInline(trimmed.slice(2), `h1-${i}`)}
        </h2>
      );
      i += 1;
      continue;
    }

    // Editorial pull quote (top/bottom hairline dividers, italic Fraunces serif — no thick left border)
    if (trimmed.startsWith('> ')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('> ')) {
        quoteLines.push(lines[i].trim().slice(2));
        i += 1;
      }
      blocks.push(
        <blockquote
          key={`q-${i}`}
          className="my-9 py-6 border-y border-[#E5E5E3] font-serif italic text-xl sm:text-2xl text-[#0F0F0E] leading-relaxed"
        >
          {renderInline(quoteLines.join(' '), `q-${i}`)}
        </blockquote>
      );
      continue;
    }

    // Unordered list
    if (/^[-*]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*]\s+/, ''));
        i += 1;
      }
      blocks.push(
        <ul key={`ul-${i}`} className="my-6 space-y-2.5 pl-6 list-disc marker:text-[#6B6A66]">
          {items.map((item, idx) => (
            <li key={`uli-${i}-${idx}`} className="text-[16px] leading-[1.75] text-[#292826]">
              {renderInline(item, `uli-${i}-${idx}`)}
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
        i += 1;
      }
      blocks.push(
        <ol key={`ol-${i}`} className="my-6 space-y-2.5 pl-6 list-decimal marker:text-[#6B6A66] marker:font-mono marker:text-sm">
          {items.map((item, idx) => (
            <li key={`oli-${i}-${idx}`} className="text-[16px] leading-[1.75] text-[#292826]">
              {renderInline(item, `oli-${i}-${idx}`)}
            </li>
          ))}
        </ol>
      );
      continue;
    }

    // Paragraph (collect consecutive plain lines)
    const paraLines: string[] = [trimmed];
    i += 1;
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !lines[i].trim().startsWith('#') &&
      !lines[i].trim().startsWith('>') &&
      !lines[i].trim().startsWith('```') &&
      !/^[-*]\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim()) &&
      !/^!\[([^\]]*)\]\(([^)]+)\)$/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i += 1;
    }

    const applyDropCap = enableDropCap && !firstParagraphSeen;
    firstParagraphSeen = true;

    blocks.push(
      <p
        key={`p-${i}`}
        className={`my-5 text-[16px] sm:text-[17px] leading-[1.8] text-[#292826] ${
          applyDropCap ? 'editorial-dropcap' : ''
        }`}
      >
        {renderInline(paraLines.join(' '), `p-${i}`)}
      </p>
    );
  }

  return <div className="max-w-none">{blocks}</div>;
}
