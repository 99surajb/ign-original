import { Pool } from 'pg';
import bcrypt from 'bcrypt';

const pool = new Pool({
  connectionString: 'postgresql://ign_dev_user:change_me@localhost:5432/ign_original_dev',
});

const U1 = '11111111-1111-1111-1111-111111111111';
const U2 = '22222222-2222-2222-2222-222222222222';
const C1 = 'c1111111-1111-1111-1111-111111111111';
const C2 = 'c2222222-2222-2222-2222-222222222222';
const C3 = 'c3333333-3333-3333-3333-333333333333';
const C4 = 'c4444444-4444-4444-4444-444444444444';
const C5 = 'c5555555-5555-5555-5555-555555555555';
const C6 = 'c6666666-6666-6666-6666-666666666666';

async function seed() {
  const hashedPassword = await bcrypt.hash('admin123', 10);
  await pool.query(
    `INSERT INTO users (id, email, password_hash, display_name, role, is_active, email_verified)
     VALUES ($1, $2, $3, 'Admin User', 'admin', true, true)
     ON CONFLICT (email) DO NOTHING`,
    [U1, 'admin@tornring.com', hashedPassword]
  );

  const hashedPassword2 = await bcrypt.hash('reader123', 10);
  await pool.query(
    `INSERT INTO users (id, email, password_hash, display_name, role, is_active, email_verified)
     VALUES ($1, $2, $3, 'Reader User', 'reader', true, true)
     ON CONFLICT (email) DO NOTHING`,
    [U2, 'reader@tornring.com', hashedPassword2]
  );

  const categories = [
    [C1, 'gaming', 'Gaming', 'Video game news and features', '#ef4444', 1, null],
    [C2, 'anime', 'Anime', 'Anime series, films, and culture', '#f97316', 2, null],
    [C3, 'esports', 'Esports', 'Competitive gaming coverage', '#10b981', 3, null],
    [C4, 'tech', 'Tech', 'Gaming hardware and technology', '#3b82f6', 4, null],
    [C5, 'reviews', 'Reviews', 'Game reviews and scores', '#8b5cf6', 5, null],
    [C6, 'videos', 'Videos', 'Video features and showcases', '#06b6d4', 6, null],
  ];
  for (const [id, slug, name, desc, color, sortOrder, parentId] of categories) {
    await pool.query(
      `INSERT INTO categories (id, slug, name, description, color, sort_order, parent_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (slug) DO NOTHING`,
      [id, slug, name, desc, color, sortOrder, parentId]
    );
  }

  const now = new Date().toISOString();
  const contentItems = [
    ['11111111-1111-1111-1111-111111111112', 'article', 'future-of-open-world-gaming', 'Exploring the Future of Open-World Gaming', 'A deep dive into the evolving landscape of open-world game design and player agency in 2026.', 'Full article body content goes here...', U1, C1, 'published', now, false, 12, null, null, null, now, now],
    ['22222222-2222-2222-2222-222222222212', 'article', 'anime-adaptations-2026', 'Anime Adaptations Worth Watching in 2026', 'From manga to screen: the best anime adaptations releasing this year.', 'Body content...', U2, C2, 'published', now, false, 8, null, null, null, now, now],
    ['33333333-3333-3333-3333-333333333312', 'article', 'esports-tournament-recap', 'Major Tournament Recap: Finals Highlights', 'Key moments and standout performances from the latest championship.', 'Body content...', U2, C3, 'published', now, false, 6, null, null, null, now, now],
    ['44444444-4444-4444-4444-444444444412', 'review', 'review-zelda-tears-of-the-kingdom', 'The Legend of Zelda: Tears of the Kingdom — Review', 'A masterpiece that redefines what open-world adventure can be.', 'Body content...', U1, C1, 'published', now, true, 15, null, null, null, now, now],
  ];
  for (const row of contentItems) {
    await pool.query(
      `INSERT INTO content_items (id, type, slug, title, excerpt, body, author_id, category_id, status, published_at, featured, reading_time_min, meta_title, meta_description, canonical_url, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)
       ON CONFLICT (slug) DO NOTHING`,
      row
    );
  }

  console.log('Seed data inserted successfully');
  await pool.end();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
