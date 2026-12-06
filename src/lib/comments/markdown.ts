/**
 * Safe Markdown rendering for comment bodies.
 *
 * Untrusted comment text goes through `marked` with a hardened renderer and
 * then a strict `DOMPurify` allowlist pass, so commenters can use basic
 * Markdown (bold, italics, code, quotes, lists, links) without being able
 * to inject scripts, images, or heading markup that hijacks page structure.
 *
 * Layers:
 *   1. `marked` renderer overrides:
 *      - raw HTML (block or inline) is escaped to literal text,
 *      - `![alt](url)` never becomes an <img> — http(s) URLs become plain
 *        links, everything else collapses to literal text,
 *      - headings render as bold paragraphs so comments can't break the
 *        page's heading hierarchy,
 *      - links only allow http:, https: and mailto:, and always carry
 *        rel="ugc nofollow noopener noreferrer" target="_blank".
 *   2. `DOMPurify.sanitize` with a strict tag/attribute allowlist and URI
 *      regexp, as a second, independent belt-and-suspenders pass.
 *
 * The exported helper is pure and runs anywhere (browser bundle, Bun tests)
 * — in non-DOM runtimes the caller must install a global `window` first
 * (see markdown.test.ts) or the sanitizer falls back to fully-escaped text.
 */
import { Marked, type Renderer, type RendererObject, type Tokens } from 'marked';
import DOMPurify from 'dompurify';

/** Only these URI schemes may appear in link/image hrefs. */
const SAFE_PROTOCOL = /^(?:https?:|mailto:)/i;

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** REL applied to every link rendered from comment Markdown. */
export const LINK_REL = 'ugc nofollow noopener noreferrer';

/**
 * Strip characters browsers ignore while resolving URL schemes, then test
 * against the safe-protocol list. Anything that doesn't pass is treated as
 * "not a link" by the renderer.
 */
function isSafeHref(href: string): boolean {
  const cleaned = href.replace(/[\u0000-\u0020]/g, '');
  return SAFE_PROTOCOL.test(cleaned);
}

const renderer: RendererObject = {
  // Raw HTML — block or inline — is never trusted. Escape it so it shows
  // up as literal source text instead of reaching the DOM.
  html(this: Renderer, { text }: Tokens.HTML | Tokens.Tag) {
    return escapeHtml(text);
  },

  // Headings become bold paragraphs: comments must not hijack the page's
  // heading hierarchy (a11y + SEO).
  heading(this: Renderer, { tokens }: Tokens.Heading) {
    return `<p><strong>${this.parser.parseInline(tokens)}</strong></p>`;
  },

  // Links: only http(s)/mailto survive, and all of them are untrusted UGC
  // — so they open in a new tab, unfollowed, with referrers stripped.
  link(this: Renderer, { href, tokens }: Tokens.Link) {
    const text = this.parser.parseInline(tokens) || escapeHtml(href);
    if (!isSafeHref(href)) return text;
    return `<a href="${escapeHtml(href)}" rel="${LINK_REL}" target="_blank">${text}</a>`;
  },

  // Images are never rendered: no <img>, no tracking pixels. http(s) URLs
  // degrade to a plain safe link; other schemes degrade to literal text.
  image(this: Renderer, { href, text, tokens }: Tokens.Image) {
    const alt = text || this.parser.parseInline(tokens);
    if (!isSafeHref(href)) return escapeHtml(`![${text}](${href})`);
    return `<a href="${escapeHtml(href)}" rel="${LINK_REL}" target="_blank">${alt || escapeHtml(href)}</a>`;
  },
};

const commentMarked = new Marked(
  { gfm: true, breaks: true },
  { renderer },
);

const ALLOWED_TAGS = ['p', 'br', 'strong', 'em', 'del', 'code', 'pre', 'blockquote', 'ul', 'ol', 'li', 'a'];
const ALLOWED_ATTR = ['href', 'rel', 'target'];
const ALLOWED_URI_REGEXP = /^(?:https?:|mailto:)/i;

const DOMPURIFY_CONFIG = {
  ALLOWED_TAGS,
  ALLOWED_ATTR,
  ALLOWED_URI_REGEXP,
  // rel/target carry fixed, self-generated values ("ugc nofollow noopener
  // noreferrer" and "_blank") that never look like URIs. DOMPurify checks
  // every allowed attribute against ALLOWED_URI_REGEXP, so exempt them or
  // it would strip them off every link we render.
  ADD_URI_SAFE_ATTR: ['rel', 'target'],
};

type DOMPurifyInstance = typeof DOMPurify;
let sanitizer: DOMPurifyInstance | null = null;

/**
 * Resolve a supported DOMPurify instance. In the browser the default
 * export is already usable; calling it with the global window re-creates
 * a fresh instance, which also works in non-DOM runtimes (Bun tests) once
 * a `window` global has been installed.
 */
function getSanitizer(): DOMPurifyInstance | null {
  if (sanitizer) return sanitizer;
  try {
    const win = typeof window === 'undefined' ? undefined : window;
    const instance = (DOMPurify as unknown as (w?: Window) => DOMPurifyInstance)(win);
    if (instance && instance.isSupported) sanitizer = instance;
  } catch {
    /* No usable DOM — fall back to escaping below. */
  }
  return sanitizer;
}

/**
 * Render untrusted comment Markdown to safe HTML.
 *
 * If no sanitizer is available (unsupported environment), the raw text is
 * fully escaped instead — output is never trusted unless sanitized.
 */
export function renderCommentMarkdown(markdown: string): string {
  const source = typeof markdown === 'string' ? markdown : String(markdown ?? '');
  const html = commentMarked.parse(source, { async: false }) as string;
  const purify = getSanitizer();
  if (!purify) return escapeHtml(source);
  return purify.sanitize(html, DOMPURIFY_CONFIG) as string;
}
