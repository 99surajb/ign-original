import { Pool } from 'pg';
import { encryptToString } from '../src/lib/encryption';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://ign_dev_user:change_me@localhost:5432/ign_original_dev',
});

function isEncrypted(value: string): boolean {
  try {
    const parsed = JSON.parse(value);
    return typeof parsed === 'object' && parsed !== null &&
      typeof parsed.iv === 'string' &&
      typeof parsed.ciphertext === 'string' &&
      typeof parsed.tag === 'string';
  } catch {
    return false;
  }
}

async function migrate() {
  try {
    // Fetch all twitch_accounts records
    const result = await pool.query(
      'SELECT id, access_token, refresh_token FROM twitch_accounts'
    );
    const rows = result.rows;

    if (rows.length === 0) {
      console.log('No twitch_accounts records to migrate.');
      await pool.end();
      return;
    }

    console.log(`Found ${rows.length} twitch_accounts record(s) to check for migration.`);

    let encryptedCount = 0;
    let skippedCount = 0;
    let errorCount = 0;

    for (const row of rows) {
      let needsUpdate = false;
      const updates: Record<string, string> = {};

      // Check and encrypt access_token if plaintext
      if (row.access_token && !isEncrypted(row.access_token)) {
        try {
          updates.access_token = encryptToString(row.access_token);
          needsUpdate = true;
        } catch (err) {
          console.error(`Failed to encrypt access_token for id ${row.id}:`, err);
          errorCount++;
        }
      }

      // Check and encrypt refresh_token if plaintext
      if (row.refresh_token && !isEncrypted(row.refresh_token)) {
        try {
          updates.refresh_token = encryptToString(row.refresh_token);
          needsUpdate = true;
        } catch (err) {
          console.error(`Failed to encrypt refresh_token for id ${row.id}:`, err);
          errorCount++;
        }
      }

      if (needsUpdate) {
        const setClause = Object.keys(updates)
          .map((key, idx) => `${key} = $${idx + 2}`)
          .join(', ');
        await pool.query(
          `UPDATE twitch_accounts SET ${setClause}, updated_at = NOW() WHERE id = $1`,
          [row.id, ...Object.values(updates)]
        );
        encryptedCount++;
      } else {
        skippedCount++;
      }
    }

    console.log(`Migration complete: ${encryptedCount} record(s) encrypted, ${skippedCount} already encrypted or empty, ${errorCount} error(s).`);
  } catch (err) {
    console.error('Migration failed:', err);
    process.exit(1);
  } finally {
    try {
      await pool.end();
    } catch {
      // Pool may already be closed
    }
  }
}

migrate();
