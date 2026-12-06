import { Marked, Renderer } from 'marked';
import { escapeHtml, slugify } from './http';

export interface TocHeading {
  id: string;
  text: string;
  depth: 2 | 3;
}

function safeUrl(href: string | null | undefined, kind: 'link' | 'image'): string | null {
  if (!href) return null;
  const trimmed = href.trim();
  if (!trimmed || trimmed.length > 2000) return null;
  if (kind === 'link' && trimmed.startsWith('#') && !trimmed.includes(':')) {
    return trimmed;
  }
  if (trimmed.startsWith('/') && !trimmed.startsWith('//') && !trimmed.toLowerCase().includes('javascript:')) {
    return trimmed;
  }
  try {
    const url = new URL(trimmed);
    const protocol = url.protocol.toLowerCase();
    if (protocol === 'https:' || protocol === 'http:') return url.href;
    if (kind === 'link' && protocol === 'mailto:') return url.href;
  } catch {
    return null;
  }
  return null;
}

function stripDangerous(html: string): string {
  return html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<script\b[^>]*\/?>/gi, '')
    .replace(/<\/script>/gi, '')
    .replace(/\son\w+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/javascript\s*:/gi, '');
}

function decodeBasicEntities(text: string): string {
  return text
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&gt;/g, '>')
    .replace(/&lt;/g, '<')
    .replace(/&amp;/g, '&');
}

function stripHtmlTags(html: string): string {
  return decodeBasicEntities(html.replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();
}

export function renderArticleMarkdown(markdown: string): { html: string; headings: TocHeading[] } {
  if (!markdown) return { html: '', headings: [] };

  const headings: TocHeading[] = [];
  const usedIds = new Map<string, number>();
  const renderer = new Renderer();

  renderer.html = () => '';

  renderer.link = function ({ href, title, tokens }) {
    const text = this.parser.parseInline(tokens);
    const url = safeUrl(href, 'link');
    if (!url) return text;
    const titleAttr = title ? ` title="${escapeHtml(title)}"` : '';
    return `<a href="${escapeHtml(url)}"${titleAttr} rel="noopener noreferrer">${text}</a>`;
  };

  renderer.image = function ({ href, title, text }) {
    const url = safeUrl(href, 'image');
    if (!url) return '';
    const titleAttr = title ? ` title="${escapeHtml(title)}"` : '';
    const alt = escapeHtml(text || '');
    return `<img class="prose-img" src="${escapeHtml(url)}" alt="${alt}"${titleAttr} loading="lazy" decoding="async">`;
  };

  renderer.heading = function ({ depth, tokens }) {
    const inlineHtml = this.parser.parseInline(tokens);
    if (depth === 2 || depth === 3) {
      const plain = stripHtmlTags(inlineHtml);
      const base = slugify(plain) || 'section';
      const count = usedIds.get(base) || 0;
      usedIds.set(base, count + 1);
      const id = count === 0 ? base : `${base}-${count + 1}`;
      headings.push({ id, text: plain, depth });
      return `<h${depth} id="${escapeHtml(id)}">${inlineHtml}</h${depth}>\n`;
    }
    return `<h${depth}>${inlineHtml}</h${depth}>\n`;
  };

  renderer.code = function ({ text, lang }) {
    const cleanLang = (lang || '').trim().split(/\s+/)[0]?.toLowerCase() || '';
    const label = cleanLang || 'code';
    const langClass = cleanLang ? ` class="language-${escapeHtml(cleanLang)}"` : '';
    return `<div class="code-block">
<div class="code-block-header">
<span class="code-lang">${escapeHtml(label)}</span>
<button type="button" class="code-copy-btn" aria-label="Copy code">Copy</button>
</div>
<pre><code${langClass}>${escapeHtml(text)}</code></pre>
</div>\n`;
  };

  renderer.table = function (token) {
    let header = '';
    for (const cell of token.header) {
      header += this.tablecell(cell);
    }
    header = this.tablerow({ text: header });

    let body = '';
    for (const row of token.rows) {
      let rowCells = '';
      for (const cell of row) {
        rowCells += this.tablecell(cell);
      }
      body += this.tablerow({ text: rowCells });
    }
    const thead = header ? `<thead>${header}</thead>` : '';
    const tbody = body ? `<tbody>${body}</tbody>` : '';
    return `<div class="table-wrap"><table>${thead}${tbody}</table></div>\n`;
  };

  const parser = new Marked({
    gfm: true,
    breaks: false,
    renderer,
  });

  const raw = parser.parse(markdown, { async: false }) as string;
  return {
    html: stripDangerous(raw),
    headings,
  };
}

export function renderMarkdown(markdown: string): string {
  return renderArticleMarkdown(markdown).html;
}
