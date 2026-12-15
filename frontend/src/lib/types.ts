import { z } from 'zod';

export interface User {
  id: string;
  email: string;
  displayName: string;
  avatarUrl?: string;
  role: string;
}

export interface Category {
  id: string;
  slug: string;
  name: string;
  description?: string;
  color?: string;
}

export interface ContentItem {
  id: string;
  type: 'article' | 'review' | 'guide';
  slug: string;
  title: string;
  excerpt?: string;
  body?: string;
  author: User;
  category: Category;
  publishedAt: string;
  featured?: boolean;
  readingTimeMin?: number;
  metaTitle?: string;
  metaDescription?: string;
  canonicalUrl?: string;
  imageUrl?: string;
}

export interface Video {
  id: string;
  slug: string;
  title: string;
  description?: string;
  durationSec?: number;
  hlsManifestUrl?: string;
  mp4FallbackUrl?: string;
  posterImageUrl?: string;
  author: User;
  category: Category;
  publishedAt: string;
  featured?: boolean;
  imageUrl?: string;
}

/* --- IGN-style Game types --- */
export interface Game {
  id: number;
  name: string;
  slug: string;
  summary?: string;
  first_release_date?: number;
  rating?: number;
  aggregated_rating?: number;
  cover?: { image_id: string };
  screenshots?: Array<{ image_id: string }>;
  genres?: Array<{ name: string }>;
  platforms?: Array<{ name: string }>;
}

export interface GameImage {
  kind: 'cover' | 'screenshot';
  image_id: string;
  url: string;
}

export interface NormalizedGame {
  id: number;
  title: string;
  slug: string;
  excerpt?: string;
  releaseDate?: Date;
  rating?: number;
  aggregatedRating?: number;
  coverImageUrl?: string;
  backdropImageUrl?: string;
  screenshotImageUrls?: string[];
  genres?: string[];
  platforms?: string[];
}

/* --- Trending topic (TopTrendingBar pill) --- */
export interface TrendingTopic {
  id: string;
  label: string;
  count?: number;
  active?: boolean;
}

/* --- Review score badge (hexagonal 1-10) --- */
export interface ReviewBadge {
  score: number;
  maxScore?: number;
  color?: 'high' | 'medium' | 'low';
}

/* --- Popular story (sticky sidebar numbered 01-05) --- */
export interface PopularStory {
  rank: number;
  title: string;
  category: string;
  imageUrl?: string;
  slug: string;
}

/* --- Upcoming game release --- */
export interface UpcomingGame {
  title: string;
  releaseDate: string;
  platforms?: string[];
  imageUrl?: string;
}

export interface ApiError {
  error: string;
  message: string;
  code: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasMore?: boolean;
  };
}

export interface SearchResponse {
  data: (ContentItem | Video | NormalizedGame)[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    query: string;
  };
}

/* --- Zod schemas for runtime validation --- */
export const GameSchema = z.object({
  id: z.number(),
  name: z.string(),
  slug: z.string(),
  summary: z.string().optional(),
  first_release_date: z.number().optional(),
  rating: z.number().optional(),
  aggregated_rating: z.number().optional(),
  cover: z.object({ image_id: z.string() }).optional(),
  screenshots: z.array(z.object({ image_id: z.string() })).optional(),
  genres: z.array(z.object({ name: z.string() })).optional(),
  platforms: z.array(z.object({ name: z.string() })).optional(),
});

export type GameInput = z.infer<typeof GameSchema>;
