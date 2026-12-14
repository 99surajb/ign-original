import crypto from 'crypto';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12; // 96 bits, recommended for GCM
const KEY_LENGTH = 32; // 256 bits

function getEncryptionKey(): Buffer {
  const keyB64 = process.env.TWITCH_TOKEN_ENCRYPTION_KEY;
  if (!keyB64) {
    throw new Error('TWITCH_TOKEN_ENCRYPTION_KEY environment variable is not set');
  }
  const key = Buffer.from(keyB64, 'base64');
  if (key.length !== KEY_LENGTH) {
    throw new Error(
      `TWITCH_TOKEN_ENCRYPTION_KEY must decode to exactly ${KEY_LENGTH} bytes (256 bits), got ${key.length}`,
    );
  }
  return key;
}

export interface EncryptedPayload {
  iv: string;
  ciphertext: string;
  tag: string;
}

export function encrypt(plaintext: string): EncryptedPayload {
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);

  cipher.setAAD(Buffer.from('torntwitch', 'utf8')); // additional authenticated data

  const encrypted = Buffer.concat([
    cipher.update(plaintext, 'utf8'),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();

  return {
    iv: iv.toString('base64'),
    ciphertext: encrypted.toString('base64'),
    tag: tag.toString('base64'),
  };
}

export function decrypt(payload: EncryptedPayload): string {
  const key = getEncryptionKey();
  const iv = Buffer.from(payload.iv, 'base64');
  const ciphertext = Buffer.from(payload.ciphertext, 'base64');
  const tag = Buffer.from(payload.tag, 'base64');

  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(tag);
  decipher.setAAD(Buffer.from('torntwitch', 'utf8'));

  const decrypted = Buffer.concat([
    decipher.update(ciphertext),
    decipher.final(),
  ]);

  return decrypted.toString('utf8');
}

export function encryptToString(plaintext: string): string {
  const payload = encrypt(plaintext);
  return JSON.stringify(payload);
}

export function decryptFromString(encrypted: string): string {
  const payload: EncryptedPayload = JSON.parse(encrypted);
  return decrypt(payload);
}

export function generateEncryptionKey(): string {
  return crypto.randomBytes(KEY_LENGTH).toString('base64');
}
