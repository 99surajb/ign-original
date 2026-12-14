import { pgTable, uuid, text, timestamp, integer, boolean } from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  displayName: text('display_name').notNull(),
  avatarUrl: text('avatar_url'),
  role: text('role').notNull().default('reader'),
  isActive: boolean('is_active').notNull().default(true),
  emailVerified: boolean('email_verified').notNull().default(false),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export const categories = pgTable('categories', {
  id: uuid('id').primaryKey().defaultRandom(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  description: text('description'),
  color: text('color'),
  sortOrder: integer('sort_order').notNull().default(0),
  parentId: uuid('parent_id'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

export const contentItems = pgTable('content_items', {
  id: uuid('id').primaryKey().defaultRandom(),
  slug: text('slug').notNull().unique(),
  type: text('type').notNull(),
  title: text('title').notNull(),
  excerpt: text('excerpt'),
  body: text('body').notNull(),
  imageUrl: text('image_url'), // article cover / featured image
  authorId: uuid('author_id').references(() => users.id),
  categoryId: uuid('category_id').references(() => categories.id),
  status: text('status').notNull().default('draft'),
  publishedAt: timestamp('published_at'),
  scheduledAt: timestamp('scheduled_at'),
  featured: boolean('featured').notNull().default(false),
  readingTimeMin: integer('reading_time_min'),
  metaTitle: text('meta_title'),
  metaDescription: text('meta_description'),
  canonicalUrl: text('canonical_url'),
  sourceName: text('source_name'), // e.g. "IGN India"
  sourceUrl: text('source_url'), // original article URL
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export const videos = pgTable('videos', {
  id: uuid('id').primaryKey().defaultRandom(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  description: text('description'),
  durationSec: integer('duration_sec'),
  hlsManifestUrl: text('hls_manifest_url'),
  mp4FallbackUrl: text('mp4_fallback_url'),
  posterImageUrl: text('poster_image_url'),
  authorId: uuid('author_id').references(() => users.id),
  categoryId: uuid('category_id').references(() => categories.id),
  status: text('status').notNull().default('draft'),
  publishedAt: timestamp('published_at'),
  featured: boolean('featured').notNull().default(false),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

export const comments = pgTable('comments', {
  id: uuid('id').primaryKey().defaultRandom(),
  contentId: uuid('content_id').references(() => contentItems.id),
  parentId: uuid('parent_id'),
  authorId: uuid('author_id').references(() => users.id),
  body: text('body').notNull(),
  status: text('status').notNull().default('published'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export const twitchAccounts = pgTable('twitch_accounts', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id),
  twitchId: text('twitch_id').notNull().unique(),
  twitchLogin: text('twitch_login').notNull(),
  accessToken: text('access_token').notNull(),
  refreshToken: text('refresh_token').notNull(),
  expiresAt: timestamp('expires_at').notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

// ============================================================
// GAMING DATABASE TABLES
// ============================================================

export const gamePlatforms = pgTable('game_platforms', {
  id: uuid('id').primaryKey().defaultRandom(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  description: text('description'),
  manufacturer: text('manufacturer'),
  releaseYear: integer('release_year'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export const gameGenres = pgTable('game_genres', {
  id: uuid('id').primaryKey().defaultRandom(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  description: text('description'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export const games = pgTable('games', {
  id: uuid('id').primaryKey().defaultRandom(),
  slug: text('slug').notNull().unique(),
  externalId: text('external_id'), // IGDB/RAWG/Steam external ID
  title: text('title').notNull(),
  description: text('description'),
  excerpt: text('excerpt'),
  coverImageUrl: text('cover_image_url'),
  releaseDate: timestamp('release_date'),
  rating: integer('rating'), // 0-100
  categoryId: uuid('category_id').references(() => categories.id),
  platformId: uuid('platform_id').references(() => gamePlatforms.id),
  genreId: uuid('genre_id').references(() => gameGenres.id),
  authorId: uuid('author_id').references(() => users.id),
  status: text('status').notNull().default('draft'),
  featured: boolean('featured').notNull().default(false),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export const gameMedia = pgTable('game_media', {
  id: uuid('id').primaryKey().defaultRandom(),
  gameId: uuid('game_id').notNull().references(() => games.id),
  url: text('url').notNull(),
  type: text('type').notNull(), // screenshot, video, cover, logo
  caption: text('caption'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});
