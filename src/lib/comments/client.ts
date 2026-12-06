/**
 * edge-comments client.
 *
 * Loaded lazily (dynamic import from the Comments component, gated on
 * IntersectionObserver) so neither the API nor the Turnstile script is
 * fetched until the reader scrolls near the comments section.
 *
 * Security notes:
 *   - Untrusted text (authors, timestamps, badges, status messages, …) is
 *     only ever set via textContent / attribute values. The single
 *     innerHTML sink is the comment body, which must go through
 *     renderCommentMarkdown() (marked + DOMPurify).
 *   - All API calls send credentials: 'include' so the HttpOnly ec_client
 *     cookie works cross-origin (isOwner, reactions, edit, delete).
 */
import { COMMENTS_CONFIG } from '../../config.comments';
import { renderCommentMarkdown } from './markdown';
import type { Comment, CommentsResponse, NewCommentBody, ReactionSummary, ReactionsResponse } from './types';

/* ------------------------------------------------------------------ */
/* Cloudflare Turnstile                                                */
/* ------------------------------------------------------------------ */

interface TurnstileOptions {
  sitekey: string;
  theme?: 'light' | 'dark' | 'auto';
}

interface TurnstileApi {
  render(container: HTMLElement | string, options: TurnstileOptions): string;
  reset(widgetId?: string): void;
  remove(widgetId: string): void;
  getResponse(widgetId?: string): string | false;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

const TURNSTILE_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

let turnstileLoading: Promise<TurnstileApi> | null = null;

function loadTurnstile(): Promise<TurnstileApi> {
  if (turnstileLoading) return turnstileLoading;
  turnstileLoading = new Promise<TurnstileApi>((resolve, reject) => {
    if (window.turnstile) return resolve(window.turnstile);
    const script = document.createElement('script');
    script.src = TURNSTILE_SRC;
    script.async = true;
    script.addEventListener('load', () => {
      if (window.turnstile) resolve(window.turnstile);
      else reject(new Error('Turnstile loaded but its API is unavailable.'));
    });
    script.addEventListener('error', () => {
      turnstileLoading = null; // allow a retry on the next interaction
      reject(new Error('Failed to load the Turnstile script.'));
    });
    document.head.appendChild(script);
  });
  return turnstileLoading;
}

function currentTheme(): 'light' | 'dark' {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}

interface MountedWidget {
  container: HTMLElement;
  widgetId: string;
}

const mountedWidgets = new Set<MountedWidget>();

/** Render an explicit Turnstile widget into a container. */
async function mountTurnstile(container: HTMLElement): Promise<void> {
  try {
    const api = await loadTurnstile();
    unmountTurnstile(container);
    const widgetId = api.render(container, {
      sitekey: COMMENTS_CONFIG.turnstileSiteKey,
      theme: currentTheme(),
    });
    mountedWidgets.add({ container, widgetId });
  } catch (err) {
    console.warn('[comments] Turnstile unavailable', err);
  }
}

function unmountTurnstile(container: HTMLElement): void {
  for (const w of mountedWidgets) {
    if (w.container === container) {
      try {
        window.turnstile?.remove(w.widgetId);
      } catch {
        /* widget may already be gone */
      }
      mountedWidgets.delete(w);
    }
  }
}

function resetTurnstile(container: HTMLElement): void {
  for (const w of mountedWidgets) {
    if (w.container === container) window.turnstile?.reset(w.widgetId);
  }
}

/** Current token for a widget, or false when unsolved/unavailable. */
function turnstileToken(container: HTMLElement): string | false {
  for (const w of mountedWidgets) {
    if (w.container === container) return window.turnstile?.getResponse(w.widgetId) ?? false;
  }
  return false;
}

/** Re-render every widget when the site theme toggles light/dark. */
function watchThemeForTurnstile(): void {
  const observer = new MutationObserver(() => {
    if (!window.turnstile) return;
    for (const w of [...mountedWidgets]) {
      unmountTurnstile(w.container);
      mountTurnstile(w.container);
    }
  });
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
}

/* ------------------------------------------------------------------ */
/* Small DOM helpers                                                   */
/* ------------------------------------------------------------------ */

let uidCounter = 0;
function uid(prefix: string): string {
  uidCounter += 1;
  return `ec-${prefix}-${uidCounter}`;
}

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

const CLASS = {
  input:
    'w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-text placeholder:text-text-muted focus:border-accent focus:outline-none',
  button:
    'rounded-md border border-border bg-surface px-3 py-1.5 text-sm font-medium text-text transition-colors hover:bg-bg-subtle disabled:cursor-not-allowed disabled:opacity-50',
  buttonPrimary:
    'rounded-md border border-transparent bg-accent px-4 py-2 text-sm font-medium text-accent-contrast transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50',
  buttonDanger:
    'rounded-md border border-border bg-surface px-3 py-1.5 text-sm font-medium text-accent transition-colors hover:bg-bg-subtle disabled:cursor-not-allowed disabled:opacity-50',
  actionLink:
    'text-xs font-medium text-text-muted transition-colors hover:text-text focus:outline-none focus-visible:underline disabled:cursor-not-allowed disabled:opacity-50',
  actionLinkDanger:
    'text-xs font-medium text-text-muted transition-colors hover:text-accent focus:outline-none focus-visible:underline disabled:cursor-not-allowed disabled:opacity-50',
  badge:
    'rounded-full border border-accent px-2 py-0.5 text-[11px] font-medium leading-none text-accent',
  badgeMuted:
    'rounded-full border border-border px-2 py-0.5 text-[11px] font-medium leading-none text-text-muted',
  status: 'text-sm text-text-muted',
  statusError: 'text-sm text-accent',
} as const;

type StatusKind = 'info' | 'error';

function setStatus(node: HTMLElement, message: string, kind: StatusKind = 'info'): void {
  node.className = kind === 'error' ? CLASS.statusError : CLASS.status;
  node.textContent = message;
}

/* ------------------------------------------------------------------ */
/* API                                                                 */
/* ------------------------------------------------------------------ */

class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/**
 * Fetch wrapper. Every request carries credentials: 'include' — the
 * HttpOnly ec_client cookie set by the API must travel cross-origin for
 * isOwner detection, reactions, edits and deletes to work.
 */
async function apiFetch<T>(url: string | URL, method: string, json?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      method,
      credentials: 'include',
      headers: json === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: json === undefined ? undefined : JSON.stringify(json),
    });
  } catch {
    throw new ApiError(0, 'Network error — please try again.');
  }
  if (!res.ok) {
    let message = `Request failed (HTTP ${res.status}).`;
    try {
      const data = (await res.json()) as { message?: unknown; error?: unknown };
      const detail = data.message ?? data.error;
      if (typeof detail === 'string' && detail.length > 0) message = detail;
    } catch {
      /* non-JSON error body — keep the generic message */
    }
    throw new ApiError(res.status, message);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

/** Production or staging API, with an env override for local dev. */
function resolveApiBase(): string {
  const override = import.meta.env.PUBLIC_COMMENTS_API as string | undefined;
  if (override) return override.replace(/\/+$/, '');
  const { hostname } = window.location;
  const staging = hostname === 'staging.umstek.com' || hostname.endsWith('.staging.umstek.com');
  return staging ? COMMENTS_CONFIG.stagingApi : COMMENTS_CONFIG.prodApi;
}

/* ------------------------------------------------------------------ */
/* Relative timestamps                                                */
/* ------------------------------------------------------------------ */

const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' });

const TIME_UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ['year', 31_536_000_000],
  ['month', 2_592_000_000],
  ['week', 604_800_000],
  ['day', 86_400_000],
  ['hour', 3_600_000],
  ['minute', 60_000],
  ['second', 1_000],
];

function relativeTime(timestamp: number): string {
  const diff = timestamp - Date.now();
  for (const [unit, ms] of TIME_UNITS) {
    if (Math.abs(diff) >= ms) return rtf.format(Math.round(diff / ms), unit);
  }
  return rtf.format(Math.round(diff / 1_000), 'second');
}

function fullTime(timestamp: number): string {
  return new Date(timestamp).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

/* ------------------------------------------------------------------ */
/* Reactions                                                           */
/* ------------------------------------------------------------------ */

const REACTION_LABELS: Record<string, string> = {
  thumbs_up: 'Like',
  heart: 'Love',
  laugh: 'Laugh',
  rocket: 'Rocket',
  eyes: 'Eyes',
};

function copySummary(summary: ReactionSummary): ReactionSummary {
  return { counts: { ...summary.counts }, viewer: [...summary.viewer] };
}

interface ReactionScope {
  /** Live summary backing this bar. */
  get(): ReactionSummary;
  /** Replace the summary (optimistic update or server reconciliation). */
  set(summary: ReactionSummary): void;
  /** Comment id for per-comment bars; absent/null for thread-level. */
  commentId?: string;
}

interface ReactionsBarHandle {
  el: HTMLElement;
  sync(): void;
}

function createReactionsBar(scope: ReactionScope, reactionsUrl: string): ReactionsBarHandle {
  const bar = el('div', 'flex flex-wrap items-center gap-1.5');
  const buttons = new Map<string, HTMLButtonElement>();
  const counts = new Map<string, HTMLElement>();
  let inFlight = false;

  const sync = () => {
    const summary = scope.get();
    for (const emoji of Object.keys(COMMENTS_CONFIG.emojis)) {
      const btn = buttons.get(emoji);
      const count = counts.get(emoji);
      if (!btn || !count) continue;
      const total = summary.counts[emoji] ?? 0;
      const active = summary.viewer.includes(emoji);
      btn.setAttribute('aria-pressed', String(active));
      btn.setAttribute(
        'aria-label',
        `${REACTION_LABELS[emoji] ?? emoji} — ${total} so far. You ${active ? 'have' : "haven't"} reacted.`,
      );
      count.textContent = total > 0 ? String(total) : '';
      count.hidden = total === 0;
      btn.className =
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-sm leading-none transition-colors disabled:cursor-not-allowed disabled:opacity-50 ' +
        (active
          ? 'border-accent bg-bg-subtle text-accent'
          : 'border-border bg-surface text-text-muted hover:bg-bg-subtle hover:text-text');
    }
  };

  for (const [emoji, glyph] of Object.entries(COMMENTS_CONFIG.emojis)) {
    const btn = el('button');
    btn.type = 'button';
    const count = el('span', 'text-xs tabular-nums');
    btn.append(glyph, count);
    buttons.set(emoji, btn);
    counts.set(emoji, count);
    btn.addEventListener('click', async () => {
      if (inFlight) return;
      inFlight = true;
      sync();
      const before = copySummary(scope.get());
      // Optimistic toggle.
      const optimistic = copySummary(scope.get());
      const had = optimistic.viewer.includes(emoji);
      optimistic.viewer = had
        ? optimistic.viewer.filter((e) => e !== emoji)
        : [...optimistic.viewer, emoji];
      optimistic.counts[emoji] = Math.max(0, (optimistic.counts[emoji] ?? 0) + (had ? -1 : 1));
      scope.set(optimistic);
      sync();
      try {
        const res = await apiFetch<ReactionsResponse>(reactionsUrl, 'PUT', {
          emoji,
          commentId: scope.commentId ?? null,
        });
        scope.set(res.reactions); // server truth
      } catch {
        scope.set(before); // revert
        console.warn('[comments] reaction failed');
      } finally {
        inFlight = false;
        sync();
      }
    });
    bar.append(btn);
  }

  sync();
  return { el: bar, sync };
}

/* ------------------------------------------------------------------ */
/* Comment forms                                                       */
/* ------------------------------------------------------------------ */

interface CommentFormHandle {
  form: HTMLFormElement;
  /** Inline, aria-live status line (errors, pending notices). */
  status: HTMLElement;
  /** Container holding the explicit Turnstile widget. */
  turnstile: HTMLElement;
  /** Lazily mount the widget the first time the form is shown. */
  ensureTurnstile(): void;
  setBusy(busy: boolean): void;
  /** Read + trim the user inputs. */
  read(): { author: string; body: string; website: string };
  clear(): void;
}

const BODY_MAX = 10_000;
const AUTHOR_MAX = 80;

function buildCommentForm(opts: {
  submitLabel: string;
  cancelLabel?: string;
  onCancel?: () => void;
}): CommentFormHandle {
  const form = el('form', 'space-y-3 rounded-lg border border-border bg-bg-subtle/40 p-4');

  // Name (optional, capped at 80 chars).
  const nameField = el('div', 'max-w-xs space-y-1');
  const nameId = uid('name');
  const nameLabel = el('label', 'block text-xs font-medium text-text-muted', 'Name (optional)');
  nameLabel.setAttribute('for', nameId);
  const nameInput = el('input', CLASS.input);
  nameInput.id = nameId;
  nameInput.name = 'author';
  nameInput.maxLength = AUTHOR_MAX;
  nameInput.autocomplete = 'name';
  nameInput.placeholder = 'Anonymous';
  nameField.append(nameLabel, nameInput);

  // Message (required, capped at 10,000 chars, Markdown allowed).
  const bodyField = el('div', 'space-y-1');
  const bodyId = uid('body');
  const bodyLabel = el('label', 'block text-xs font-medium text-text-muted', 'Comment');
  bodyLabel.setAttribute('for', bodyId);
  const bodyInput = el('textarea', CLASS.input);
  bodyInput.id = bodyId;
  bodyInput.name = 'body';
  bodyInput.required = true;
  bodyInput.maxLength = BODY_MAX;
  bodyInput.rows = 3;
  bodyInput.placeholder = 'Write a comment…';
  const hint = el(
    'p',
    'text-xs text-text-muted',
    'Markdown supported: **bold**, *italic*, `code`, > quotes, lists and links.',
  );
  bodyField.append(bodyLabel, bodyInput, hint);

  // Honeypot: visually hidden, unfocusable, aria-hidden. Humans never see
  // it; bots that fill it in get recorded by the API.
  const honeyId = uid('website');
  const honeyLabel = el('label', 'sr-only', 'Website');
  honeyLabel.setAttribute('for', honeyId);
  // Visually hidden and unreachable by keyboard or screen reader; only
  // form-filling bots ever populate it.
  const honeyInput = el('input', 'sr-only');
  honeyInput.id = honeyId;
  honeyInput.name = 'website';
  honeyInput.type = 'text';
  honeyInput.tabIndex = -1;
  honeyInput.autocomplete = 'off';
  honeyInput.setAttribute('aria-hidden', 'true');

  // Explicit Turnstile widget slot + submit actions on one aligned row.
  const turnstile = el('div', 'min-h-[65px]');
  turnstile.setAttribute('aria-label', 'Spam check');

  const submit = el('button', CLASS.buttonPrimary, opts.submitLabel);
  submit.type = 'submit';

  const buttons = el('div', 'flex flex-wrap items-center gap-2');
  if (opts.onCancel) {
    const cancel = el('button', CLASS.button, opts.cancelLabel ?? 'Cancel');
    cancel.type = 'button';
    cancel.addEventListener('click', opts.onCancel);
    buttons.append(cancel);
  }
  buttons.append(submit);

  const footer = el('div', 'flex flex-wrap items-center justify-between gap-3 pt-1');
  footer.append(turnstile, buttons);

  const status = el('p');
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');
  status.className = CLASS.status;

  form.append(nameField, bodyField, honeyLabel, honeyInput, footer, status);

  let turnstileMounted = false;
  const handle: CommentFormHandle = {
    form,
    status,
    turnstile,
    ensureTurnstile() {
      if (turnstileMounted) return;
      turnstileMounted = true;
      mountTurnstile(turnstile);
    },
    setBusy(busy: boolean) {
      submit.disabled = busy;
      submit.textContent = busy ? 'Posting…' : opts.submitLabel;
    },
    read() {
      return {
        author: nameInput.value.trim(),
        body: bodyInput.value.trim(),
        website: honeyInput.value,
      };
    },
    clear() {
      nameInput.value = '';
      bodyInput.value = '';
      honeyInput.value = '';
      setStatus(status, '');
    },
  };
  return handle;
}

/* ------------------------------------------------------------------ */
/* Comment tree                                                        */
/* ------------------------------------------------------------------ */

interface CommentNode {
  comment: Comment;
  children: CommentNode[];
}

/**
 * Build the tree from parentId. Comments whose parent is not (yet) loaded
 * are treated as roots so nothing is silently dropped.
 */
function buildTree(comments: Comment[]): CommentNode[] {
  const nodes = new Map<string, CommentNode>();
  for (const comment of comments) nodes.set(comment.id, { comment, children: [] });
  const roots: CommentNode[] = [];
  const placed = new Set<CommentNode>();
  for (const comment of comments) {
    const node = nodes.get(comment.id);
    const parent = comment.parentId ? nodes.get(comment.parentId) : undefined;
    if (node && parent && parent !== node) {
      parent.children.push(node);
      placed.add(node);
    } else if (node) {
      roots.push(node);
      placed.add(node);
    }
  }
  // Safety net: cycles or dangling parents must never hide a comment.
  for (const node of nodes.values()) {
    if (!placed.has(node)) roots.push(node);
  }
  // Oldest first at every level (GET already uses order=asc).
  const sortNodes = (list: CommentNode[]): CommentNode[] => {
    list.sort((a, b) => a.comment.createdAt - b.comment.createdAt);
    for (const child of list) sortNodes(child.children);
    return list;
  };
  return sortNodes(roots);
}

/* ------------------------------------------------------------------ */
/* Component bootstrap                                                 */
/* ------------------------------------------------------------------ */

interface CommentsState {
  root: HTMLElement;
  apiBase: string;
  commentsUrl: string;
  reactionsUrl: string;
  comments: Comment[];
  threadReactions: ReactionSummary;
  nextCursor: string | null;
  /** Rebuilt whenever the comment set changes. */
  listEl: HTMLElement;
  loadMoreBtn: HTMLButtonElement;
  listStatus: HTMLElement;
  countEl: HTMLElement;
  syncThreadReactions(): void;
}

function renderCommentList(state: CommentsState): void {
  // Tear down any Turnstile widgets living in reply forms before the
  // subtree is discarded.
  unmountTurnstileIn(state.listEl);
  state.listEl.replaceChildren();
  const total = state.comments.filter((c) => !c.deleted).length;
  state.countEl.textContent = total > 0 ? `(${total})` : '';
  const tree = buildTree(state.comments);
  if (tree.length === 0) {
    const empty = el(
      'p',
      'text-sm text-text-muted',
      'No comments yet. Be the first to say something.',
    );
    state.listEl.append(empty);
  } else {
    const top = el('div', 'divide-y divide-border');
    for (const node of tree) {
      const item = buildCommentArticle(state, node);
      item.classList.add('py-4', 'first:pt-0');
      top.append(item);
    }
    state.listEl.append(top);
  }
  state.loadMoreBtn.hidden = state.nextCursor === null;
}

function buildCommentArticle(state: CommentsState, node: CommentNode): HTMLElement {
  const comment = node.comment;
  const article = el('article', 'comment');
  article.dataset.commentId = comment.id;

  if (comment.deleted) {
    const placeholder = el('p', 'text-sm italic text-text-muted', '[deleted]');
    article.append(placeholder);
    if (node.children.length > 0) {
      const children = el('div', 'mt-3 space-y-4 border-l border-border pl-4 sm:pl-5');
      for (const child of node.children) children.append(buildCommentArticle(state, child));
      article.append(children);
    }
    return article;
  }

  // ---- Header: author, badges, timestamp, edited marker ----
  const header = el('div', 'flex flex-wrap items-center gap-x-2 gap-y-1');
  const author = el('span', 'text-sm font-semibold text-text', comment.author || 'Anonymous');
  header.append(author);
  if (comment.isAdmin) {
    header.append(el('span', CLASS.badge, 'Author'));
  }
  const time = el('time', 'text-xs text-text-muted', relativeTime(comment.createdAt));
  time.dateTime = new Date(comment.createdAt).toISOString();
  time.title = fullTime(comment.createdAt);
  header.append(time);
  if (comment.updatedAt > comment.createdAt) {
    header.append(el('span', 'text-xs text-text-muted', '(edited)'));
  }

  // ---- Body: sanitized Markdown. The ONLY innerHTML sink. ----
  const body = el('div', 'comment-body');
  body.innerHTML = renderCommentMarkdown(comment.body);

  // ---- Actions + inline slot (reply form / edit form / delete confirm) ----
  const actions = el('div', 'mt-2 flex flex-wrap items-center gap-3');
  const slot = el('div', 'mt-3 space-y-3');
  slot.hidden = true;

  const openSlot = (builder: () => HTMLElement) => {
    unmountTurnstileIn(slot);
    slot.replaceChildren(builder());
    slot.hidden = false;
  };
  const closeSlot = () => {
    unmountTurnstileIn(slot);
    slot.replaceChildren();
    slot.hidden = true;
  };

  const replyBtn = el('button', CLASS.actionLink, 'Reply');
  replyBtn.type = 'button';
  replyBtn.setAttribute('aria-expanded', 'false');
  replyBtn.addEventListener('click', () => {
    if (!slot.hidden && slot.dataset.mode === 'reply') {
      closeSlot();
      replyBtn.setAttribute('aria-expanded', 'false');
      return;
    }
    slot.dataset.mode = 'reply';
    replyBtn.setAttribute('aria-expanded', 'true');
    const replyForm = buildCommentForm({
      submitLabel: 'Post reply',
      cancelLabel: 'Cancel',
      onCancel: () => {
        closeSlot();
        replyBtn.setAttribute('aria-expanded', 'false');
      },
    });
    submitCommentFrom(
      state,
      replyForm,
      comment.id,
      () => {
        closeSlot();
        replyBtn.setAttribute('aria-expanded', 'false');
      },
      state.listStatus,
    );
    openSlot(() => replyForm.form);
    replyForm.ensureTurnstile();
    replyForm.form.querySelector<HTMLTextAreaElement>('textarea')?.focus();
  });
  actions.append(replyBtn);

  if (comment.isOwner) {
    const editBtn = el('button', CLASS.actionLink, 'Edit');
    editBtn.type = 'button';
    editBtn.addEventListener('click', () => {
      if (!slot.hidden && slot.dataset.mode === 'edit') {
        closeSlot();
        return;
      }
      slot.dataset.mode = 'edit';
      const editForm = buildEditForm(state, comment, closeSlot);
      openSlot(() => editForm);
    });
    actions.append(editBtn);

    const deleteBtn = el('button', CLASS.actionLinkDanger, 'Delete');
    deleteBtn.type = 'button';
    deleteBtn.addEventListener('click', () => {
      if (!slot.hidden && slot.dataset.mode === 'delete') {
        closeSlot();
        return;
      }
      slot.dataset.mode = 'delete';
      openSlot(() => buildDeleteConfirm(state, comment, closeSlot));
    });
    actions.append(deleteBtn);
  }

  article.append(header, body, actions, slot);

  // ---- Children: indented, guide line on the left ----
  if (node.children.length > 0) {
    const children = el('div', 'mt-4 space-y-4 border-l border-border pl-4 sm:pl-5');
    for (const child of node.children) children.append(buildCommentArticle(state, child));
    article.append(children);
  }
  return article;
}

function unmountTurnstileIn(scope: HTMLElement): void {
  for (const w of [...mountedWidgets]) {
    if (scope.contains(w.container)) unmountTurnstile(w.container);
  }
}

/** Inline edit form (no Turnstile — PATCH is authenticated by cookie). */
function buildEditForm(
  state: CommentsState,
  comment: Comment,
  close: () => void,
): HTMLElement {
  const wrap = el('form', 'space-y-3');
  const id = uid('edit');
  const label = el('label', 'block text-sm font-medium text-text', 'Edit comment');
  label.setAttribute('for', id);
  const textarea = el('textarea', CLASS.input);
  textarea.id = id;
  textarea.required = true;
  textarea.maxLength = BODY_MAX;
  textarea.rows = 4;
  textarea.value = comment.body;
  const status = el('p');
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');

  const save = el('button', CLASS.buttonPrimary, 'Save');
  save.type = 'submit';
  const cancel = el('button', CLASS.button, 'Cancel');
  cancel.type = 'button';
  cancel.addEventListener('click', close);
  const row = el('div', 'flex flex-wrap items-center gap-2');
  row.append(save, cancel);

  wrap.append(label, textarea, row, status);

  wrap.addEventListener('submit', async (event) => {
    event.preventDefault();
    const body = textarea.value.trim();
    if (!body) {
      setStatus(status, 'The comment cannot be empty.', 'error');
      return;
    }
    save.disabled = true;
    save.textContent = 'Saving…';
    try {
      const updated = await apiFetch<Comment>(
        `${state.commentsUrl}/${encodeURIComponent(comment.id)}`,
        'PATCH',
        { body },
      );
      const index = state.comments.findIndex((c) => c.id === comment.id);
      if (index >= 0) state.comments[index] = updated;
      close();
      renderCommentList(state);
    } catch (err) {
      setStatus(status, err instanceof Error ? err.message : 'Failed to save the edit.', 'error');
    } finally {
      save.disabled = false;
      save.textContent = 'Save';
    }
  });
  return wrap;
}

/** Inline delete confirmation — no window.confirm popups. */
function buildDeleteConfirm(
  state: CommentsState,
  comment: Comment,
  close: () => void,
): HTMLElement {
  const wrap = el('div', 'flex flex-wrap items-center gap-2');
  const question = el('span', 'text-sm text-text', 'Delete this comment?');
  const confirm = el('button', CLASS.buttonDanger, 'Yes, delete');
  confirm.type = 'button';
  const cancel = el('button', CLASS.button, 'Cancel');
  cancel.type = 'button';
  cancel.addEventListener('click', close);
  wrap.append(question, confirm, cancel);

  confirm.addEventListener('click', async () => {
    confirm.disabled = true;
    confirm.textContent = 'Deleting…';
    try {
      await apiFetch<undefined>(
        `${state.commentsUrl}/${encodeURIComponent(comment.id)}`,
        'DELETE',
      );
      const hasChildren = state.comments.some((c) => c.parentId === comment.id);
      if (hasChildren) {
        state.comments = state.comments.map((c) =>
          c.id === comment.id
            ? { ...c, author: '[deleted]', body: '', isOwner: false, isAdmin: false, deleted: true }
            : c,
        );
      } else {
        state.comments = state.comments.filter((c) => c.id !== comment.id);
      }
      close();
      renderCommentList(state);
    } catch (err) {
      confirm.disabled = false;
      confirm.textContent = 'Yes, delete';
      console.warn('[comments] delete failed', err);
      const error = el('p', CLASS.statusError, err instanceof Error ? err.message : 'Failed to delete.');
      wrap.append(error);
    }
  });
  return wrap;
}

/**
 * Wire a comment form's submit handler to the POST endpoint. `onSuccess`
 * closes reply slots / resets the main form; `statusTarget` is the live
 * region for the final notice (for replies the form itself is torn down by
 * onSuccess, so the discussion section's status line is used instead).
 */
function submitCommentFrom(
  state: CommentsState,
  form: CommentFormHandle,
  parentId: string | null,
  onSuccess: () => void,
  statusTarget?: HTMLElement,
): void {
  const finalStatus = statusTarget ?? form.status;
  form.form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const { author, body, website } = form.read();
    setStatus(form.status, '');

    if (!body) {
      setStatus(form.status, 'Please write a message first.', 'error');
      return;
    }
    if (author.length > AUTHOR_MAX) {
      setStatus(form.status, `Name must be at most ${AUTHOR_MAX} characters.`, 'error');
      return;
    }
    const token = turnstileToken(form.turnstile);
    if (!token) {
      setStatus(form.status, 'Please complete the verification.', 'error');
      return;
    }

    form.setBusy(true);
    const payload: NewCommentBody = { body, turnstileToken: token };
    if (author) payload.author = author;
    if (parentId) payload.parentId = parentId;
    if (website) payload.website = website; // honeypot: only bots fill this

    try {
      const created = await apiFetch<Comment>(state.commentsUrl, 'POST', payload);
      state.comments.push(created);
      state.comments.sort((a, b) => a.createdAt - b.createdAt);
      form.clear();
      resetTurnstile(form.turnstile);
      onSuccess();
      renderCommentList(state);
      setStatus(
        finalStatus,
        created.status === 'pending'
          ? 'Thanks — your comment is awaiting moderation.'
          : 'Comment posted.',
      );
    } catch (err) {
      setStatus(
        form.status,
        err instanceof Error ? err.message : 'Failed to post the comment.',
        'error',
      );
      resetTurnstile(form.turnstile);
    } finally {
      form.setBusy(false);
    }
  });
}

/** Fetch one page of comments (cursor-paginated). */
async function fetchComments(state: CommentsState, cursor?: string): Promise<void> {
  const url = new URL(state.commentsUrl);
  url.searchParams.set('limit', '50');
  url.searchParams.set('order', 'asc');
  if (cursor) url.searchParams.set('cursor', cursor);
  const data = await apiFetch<CommentsResponse>(url, 'GET');
  if (cursor) {
    const known = new Set(state.comments.map((c) => c.id));
    for (const comment of data.comments) {
      if (!known.has(comment.id)) state.comments.push(comment);
    }
  } else {
    state.comments = [...data.comments];
  }
  state.comments.sort((a, b) => a.createdAt - b.createdAt);
  state.nextCursor = data.nextCursor;
  state.threadReactions = data.reactions ?? { counts: {}, viewer: [] };
  state.syncThreadReactions();
}

/** Initialize the comments section. Called once, on first view. */
export async function initComments(root: HTMLElement): Promise<void> {
  const thread = root.dataset.thread ?? '/index';
  const apiBase = resolveApiBase();
  const commentsUrl = `${apiBase}/${COMMENTS_CONFIG.site}${thread}/comments`;
  const reactionsUrl = `${apiBase}/${COMMENTS_CONFIG.site}${thread}/reactions`;

  // Remove the static placeholder; enhance the existing <h2>Comments</h2>.
  root.querySelector('[data-comments-placeholder]')?.remove();
  const heading = root.querySelector('h2');
  const countEl = el('span', 'ml-1.5 text-sm font-normal text-text-muted');
  heading?.append(countEl);

  const wrapper = el('div', 'mt-4 space-y-6');
  root.append(wrapper);

  let threadBar: ReactionsBarHandle | null = null;

  const state: CommentsState = {
    root,
    apiBase,
    commentsUrl,
    reactionsUrl,
    comments: [],
    threadReactions: { counts: {}, viewer: [] },
    nextCursor: null,
    listEl: el('div'),
    loadMoreBtn: el('button', CLASS.button, 'Load more comments'),
    listStatus: el('p'),
    countEl,
    syncThreadReactions() {
      threadBar?.sync();
    },
  };

  /* ---- Post-level reactions ---- */
  threadBar = createReactionsBar(
    {
      get: () => state.threadReactions,
      set: (summary) => {
        state.threadReactions = summary;
      },
    },
    reactionsUrl,
  );
  wrapper.append(threadBar.el);

  /* ---- New comment form ---- */
  const mainForm = buildCommentForm({ submitLabel: 'Post comment' });
  submitCommentFrom(state, mainForm, null, () => undefined);
  wrapper.append(mainForm.form);
  mainForm.ensureTurnstile();

  /* ---- Comment list ---- */
  const listSection = el('div', 'space-y-4');

  state.listStatus.setAttribute('role', 'status');
  state.listStatus.setAttribute('aria-live', 'polite');
  state.listStatus.className = CLASS.status;
  state.listStatus.textContent = 'Loading comments…';

  state.listEl = el('div');
  listSection.append(state.listEl, state.listStatus);

  state.loadMoreBtn.type = 'button';
  state.loadMoreBtn.hidden = true;
  state.loadMoreBtn.addEventListener('click', async () => {
    if (!state.nextCursor) return;
    const cursor = state.nextCursor;
    state.loadMoreBtn.disabled = true;
    state.loadMoreBtn.textContent = 'Loading…';
    try {
      await fetchComments(state, cursor);
      renderCommentList(state);
    } catch (err) {
      setStatus(state.listStatus, err instanceof Error ? err.message : 'Failed to load more comments.', 'error');
    } finally {
      state.loadMoreBtn.disabled = false;
      state.loadMoreBtn.textContent = 'Load more comments';
    }
  });
  listSection.append(state.loadMoreBtn);
  wrapper.append(listSection);

  /* ---- Attribution ---- */
  const powered = el('p', 'pt-2 text-xs text-text-muted');
  const poweredLink = el('a', 'hover:underline', 'Powered by edge-comments');
  poweredLink.href = 'https://github.com/umstek/edge-comments';
  poweredLink.target = '_blank';
  poweredLink.rel = 'noopener noreferrer';
  powered.append(poweredLink);
  wrapper.append(powered);

  /* ---- Initial load ---- */
  watchThemeForTurnstile();
  try {
    await fetchComments(state);
    setStatus(state.listStatus, '');
    renderCommentList(state);
  } catch (err) {
    state.listEl.replaceChildren();
    setStatus(
      state.listStatus,
      err instanceof Error ? err.message : 'Failed to load comments.',
      'error',
    );
    const retry = el('button', CLASS.button, 'Try again');
    retry.type = 'button';
    retry.addEventListener('click', () => {
      retry.remove();
      initCommentsInto(state);
    });
    state.listEl.append(retry);
  }
}

/** Retry path for a failed initial load. */
async function initCommentsInto(state: CommentsState): Promise<void> {
  setStatus(state.listStatus, 'Loading comments…');
  try {
    await fetchComments(state);
    setStatus(state.listStatus, '');
    renderCommentList(state);
  } catch (err) {
    setStatus(
      state.listStatus,
      err instanceof Error ? err.message : 'Failed to load comments.',
      'error',
    );
  }
}
