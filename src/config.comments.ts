/**
 * edge-comments configuration. Replaces the old Giscus config.
 *
 * Comments are served by a self-hosted edge-comments deployment: the client
 * script picks the production or staging API based on the current hostname
 * (staging pages live under *.staging.umstek.com), with an optional
 * `PUBLIC_COMMENTS_API` env override for local development.
 *
 * Threads are keyed by URL path (normalized in the Comments component), so
 * they survive domain cutovers the same way the old Giscus `pathname`
 * mapping did.
 */
export const COMMENTS_CONFIG = {
  /** Site name registered with the edge-comments deployment. */
  site: 'blog',
  /** Production API base URL. */
  prodApi: 'https://comments.umstek.com',
  /** Staging API base URL, used on *.staging.umstek.com hostnames. */
  stagingApi: 'https://comments.staging.umstek.com',
  /** Cloudflare Turnstile sitekey for the comment form (explicit render). */
  turnstileSiteKey: '0x4AAAAAAGS31I97vg2qVhDn',
  /** Reaction emojis supported by the API, with their display glyphs. */
  emojis: {
    thumbs_up: '👍',
    heart: '❤️',
    laugh: '😄',
    rocket: '🚀',
    eyes: '👀',
  } as Record<string, string>,
} as const;
