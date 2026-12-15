import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';

export const articles = sqliteTable('articles', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  originalUrl: text('original_url').notNull(),
  source: text('source').notNull(),
  category: text('category').notNull(),
  excerpt: text('excerpt'),
  body: text('body'),
  imageUrl: text('image_url'),
  score: integer('score'),
  tags: text('tags'), // JSON string array
  aiGenerated: integer('ai_generated', { mode: 'boolean' }).notNull().default(false),
  publishedAt: text('published_at').notNull(),
  createdAt: text('created_at').notNull().default(new Date().toISOString()),
});
