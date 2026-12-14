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
  videoId?: string;
  author: User;
  category: Category;
  publishedAt: string;
  featured?: boolean;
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
  };
}

export interface SearchResponse {
  data: (ContentItem | Video)[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    query: string;
  };
}
