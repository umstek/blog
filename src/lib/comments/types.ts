/**
 * Types for the edge-comments v1 API.
 */

/** Per-scope reaction state: total counts plus the current viewer's emojis. */
export interface ReactionSummary {
  counts: Record<string, number>;
  viewer: string[];
}

/** A single comment as returned by the API. */
export interface Comment {
  id: string;
  parentId: string | null;
  author: string;
  body: string;
  /** Epoch milliseconds. */
  createdAt: number;
  /** Epoch milliseconds; greater than createdAt when edited. */
  updatedAt: number;
  status?: 'pending' | 'approved' | string;
  /** True when the `ec_client` cookie marks the viewer as the author. */
  isOwner: boolean;
  isAdmin: boolean;
  deleted?: boolean;
  reactions: ReactionSummary;
}

/** GET /comments response. */
export interface CommentsResponse {
  schemaVersion: number;
  site: string;
  thread: string;
  comments: Comment[];
  /** Thread-level (post) reactions. */
  reactions: ReactionSummary;
  nextCursor: string | null;
}

/** PUT /reactions response. */
export interface ReactionsResponse {
  reacted: boolean;
  reactions: ReactionSummary;
}

/** POST /comments request body. */
export interface NewCommentBody {
  author?: string;
  body: string;
  parentId?: string;
  turnstileToken?: string;
  website?: string;
}
