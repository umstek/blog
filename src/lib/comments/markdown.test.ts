/**
 * Unit tests for the safe comment-Markdown renderer (bun test).
 *
 * Bun has no DOM, so a jsdom window is installed on the global scope before
 * the first render; DOMPurify binds to it (see markdown.ts). jsdom is the
 * DOM emulation DOMPurify itself tests against.
 */
/// <reference types="bun" />
import { describe, expect, it, beforeAll } from 'bun:test';
import { JSDOM } from 'jsdom';
import { renderCommentMarkdown, LINK_REL } from './markdown';
import { COMMENTS_CONFIG } from '../../config.comments';

// The comment DOM needs: document, Element, Node, DOMParser,
// HTMLTemplateElement, MutationObserver. Install a jsdom window as a global
// so markdown.ts can hand it to DOMPurify.
beforeAll(() => {
  (globalThis as { window?: unknown }).window = new JSDOM('').window;
});

/** Tags allowed by the sanitizer — mirrors markdown.ts. */
const ALLOWED_TAGS = new Set(['p', 'br', 'strong', 'em', 'del', 'code', 'pre', 'blockquote', 'ul', 'ol', 'li', 'a']);

/** Collect every tag name present in a rendered HTML string. */
function tagsIn(html: string): Set<string> {
  return new Set((html.match(/<\s*\/?\s*([a-zA-Z][a-zA-Z0-9-]*)/g) ?? []).map((m) =>
    m.replace(/<\s*\/?\s*/, '').toLowerCase(),
  ));
}

describe('safe Markdown rendering', () => {
  it('renders bold, italic, and inline code', () => {
    const html = renderCommentMarkdown('**bold** and *italic* and `code`');
    expect(html).toContain('<strong>bold</strong>');
    expect(html).toContain('<em>italic</em>');
    expect(html).toContain('<code>code</code>');
  });

  it('renders fenced code blocks', () => {
    const html = renderCommentMarkdown('```\nconst x = 1;\n```');
    expect(html).toContain('<pre><code>');
    expect(html).toContain('const x = 1;');
  });

  it('renders blockquotes', () => {
    const html = renderCommentMarkdown('> quoted text');
    expect(html).toContain('<blockquote>');
    expect(html).toContain('quoted text');
  });

  it('renders unordered and ordered lists', () => {
    const ul = renderCommentMarkdown('- one\n- two');
    expect(ul).toContain('<ul>');
    expect(ul).toContain('<li>one</li>');
    const ol = renderCommentMarkdown('1. first\n2. second');
    expect(ol).toContain('<ol>');
    expect(ol).toContain('<li>first</li>');
  });

  it('renders https links with ugc/nofollow rel and new tab', () => {
    const html = renderCommentMarkdown('[click me](https://example.com/page)');
    expect(html).toContain('<a href="https://example.com/page"');
    expect(html).toContain(`rel="${LINK_REL}"`);
    expect(html).toContain('target="_blank"');
    expect(html).toContain('>click me</a>');
  });

  it('keeps mailto links', () => {
    const html = renderCommentMarkdown('[mail me](mailto:someone@example.com)');
    expect(html).toContain('href="mailto:someone@example.com"');
  });

  it('renders headings as bold paragraphs, never h1–h6', () => {
    const html = renderCommentMarkdown('# Big Heading\n\n### Smaller');
    expect(html).toContain('<strong>Big Heading</strong>');
    expect(html).toContain('<strong>Smaller</strong>');
    for (const h of ['h1', 'h2', 'h3', 'h4', 'h5', 'h6']) {
      expect(html).not.toContain(`<${h}`);
    }
  });

  it('only ever emits allowlisted tags', () => {
    const html = renderCommentMarkdown(
      [
        '**bold** *em* `code`',
        '```js\nblock\n```',
        '> quote',
        '- a\n- b',
        '1. c',
        '[l](https://example.com)',
        '~~gone~~',
        '# heading',
        'line one  \nline two',
      ].join('\n\n'),
    );
    for (const tag of tagsIn(html)) {
      expect(ALLOWED_TAGS.has(tag)).toBe(true);
    }
  });
});

describe('XSS and image blocking', () => {
  it('escapes script tags to literal text', () => {
    const html = renderCommentMarkdown('<script>alert(1)</script>');
    expect(html).not.toContain('<script');
    expect(html).toContain('&lt;script&gt;');
    expect(tagsIn(html).has('script')).toBe(false);
  });

  it('escapes img tags with event handlers', () => {
    const html = renderCommentMarkdown('<img src=x onerror=alert(1)>');
    expect(html).not.toContain('<img');
    // The payload survives only as escaped, visible literal text.
    expect(html).toContain('&lt;img');
    expect(tagsIn(html).has('img')).toBe(false);
  });

  it('blocks javascript: links', () => {
    const html = renderCommentMarkdown('[click](javascript:alert(1))');
    expect(html).not.toContain('javascript:');
    expect(html).toContain('click');
  });

  it('blocks obfuscated javascript: links', () => {
    const html = renderCommentMarkdown('[click](JavaScript&#58;alert(1))');
    expect(html.toLowerCase()).not.toContain('javascript:');
  });

  it('blocks data: links', () => {
    const html = renderCommentMarkdown('[boom](data:text/html;base64,PHNjcmlwdD4=)');
    expect(html).not.toContain('data:');
    expect(html).toContain('boom');
  });

  it('never renders Markdown images as <img>', () => {
    const html = renderCommentMarkdown('![tracker](https://evil.test/p.gif)');
    expect(html).not.toContain('<img');
    expect(html).not.toContain('src=');
    // http(s) image URLs degrade to a safe link instead.
    expect(html).toContain('href="https://evil.test/p.gif"');
    expect(html).toContain(`rel="${LINK_REL}"`);
  });

  it('renders non-http image Markdown as plain literal text', () => {
    const html = renderCommentMarkdown('![alt](javascript:alert(1))');
    expect(html).not.toContain('<img');
    expect(html).not.toContain('href=');
    // The payload survives only as visible literal text, never as markup.
    expect(html).toContain('![alt]');
  });

  it('never turns smuggled markup into real tags', () => {
    // Raw HTML is escaped at the marked layer; DOMPurify re-checks it.
    const html = renderCommentMarkdown('<strong onclick="alert(1)">hi</strong>');
    expect(html).not.toContain('<strong');
    expect(tagsIn(html).has('strong')).toBe(false);
    expect(html).toContain('hi');
  });
});

describe('config sanity', () => {
  it('exposes exactly the five supported reaction emojis', () => {
    expect(Object.keys(COMMENTS_CONFIG.emojis).sort()).toEqual(
      ['eyes', 'heart', 'laugh', 'rocket', 'thumbs_up'].sort(),
    );
  });
});
