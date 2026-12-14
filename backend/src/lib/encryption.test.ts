import { describe, it, expect } from 'vitest';
import {
  encrypt,
  decrypt,
  encryptToString,
  decryptFromString,
  generateEncryptionKey,
} from './encryption';

describe('Encryption (AES-256-GCM)', () => {
  const testKey = generateEncryptionKey();
  process.env.TWITCH_TOKEN_ENCRYPTION_KEY = testKey;

  describe('encrypt/decrypt round-trip', () => {
    it('should encrypt and decrypt a plaintext string', () => {
      const plaintext = 'my-secret-access-token-12345';
      const encrypted = encrypt(plaintext);
      const decrypted = decrypt(encrypted);
      expect(decrypted).toBe(plaintext);
    });

    it('should handle empty string', () => {
      const plaintext = '';
      const encrypted = encrypt(plaintext);
      const decrypted = decrypt(encrypted);
      expect(decrypted).toBe(plaintext);
    });

    it('should handle long plaintext', () => {
      const plaintext = 'a'.repeat(10000);
      const encrypted = encrypt(plaintext);
      const decrypted = decrypt(encrypted);
      expect(decrypted).toBe(plaintext);
    });

    it('should handle unicode characters', () => {
      const plaintext = 'トークン-トークン-🔑-émoji';
      const encrypted = encrypt(plaintext);
      const decrypted = decrypt(encrypted);
      expect(decrypted).toBe(plaintext);
    });
  });

  describe('encryptToString/decryptFromString round-trip', () => {
    it('should encrypt and decrypt via string serialization', () => {
      const plaintext = 'refresh-token-xyz789';
      const encrypted = encryptToString(plaintext);
      const decrypted = decryptFromString(encrypted);
      expect(decrypted).toBe(plaintext);
    });

    it('should produce a JSON string', () => {
      const plaintext = 'test-token';
      const encrypted = encryptToString(plaintext);
      const parsed = JSON.parse(encrypted);
      expect(parsed).toHaveProperty('iv');
      expect(parsed).toHaveProperty('ciphertext');
      expect(parsed).toHaveProperty('tag');
      expect(typeof parsed.iv).toBe('string');
      expect(typeof parsed.ciphertext).toBe('string');
      expect(typeof parsed.tag).toBe('string');
    });
  });

  describe('tampered ciphertext rejection', () => {
    it('should reject tampered iv', () => {
      const plaintext = 'test-token';
      const encrypted = encryptToString(plaintext);
      const parsed = JSON.parse(encrypted);
      // Tamper with the iv (flip a bit)
      const ivBytes = Buffer.from(parsed.iv, 'base64');
      ivBytes[0] = ivBytes[0] ^ 0xff;
      parsed.iv = ivBytes.toString('base64');
      expect(() => decryptFromString(JSON.stringify(parsed))).toThrow();
    });

    it('should reject tampered ciphertext', () => {
      const plaintext = 'test-token';
      const encrypted = encryptToString(plaintext);
      const parsed = JSON.parse(encrypted);
      // Tamper with the ciphertext (flip a bit)
      const ctBytes = Buffer.from(parsed.ciphertext, 'base64');
      ctBytes[0] = ctBytes[0] ^ 0xff;
      parsed.ciphertext = ctBytes.toString('base64');
      expect(() => decryptFromString(JSON.stringify(parsed))).toThrow();
    });

    it('should reject tampered auth tag', () => {
      const plaintext = 'test-token';
      const encrypted = encryptToString(plaintext);
      const parsed = JSON.parse(encrypted);
      // Tamper with the auth tag (flip a bit)
      const tagBytes = Buffer.from(parsed.tag, 'base64');
      tagBytes[0] = tagBytes[0] ^ 0xff;
      parsed.tag = tagBytes.toString('base64');
      expect(() => decryptFromString(JSON.stringify(parsed))).toThrow();
    });

    it('should reject malformed JSON payload', () => {
      expect(() => decryptFromString('not-json')).toThrow();
    });

    it('should reject missing fields in payload', () => {
      expect(() => decryptFromString(JSON.stringify({ iv: 'abc' }))).toThrow();
    });
  });

  describe('random IV uniqueness', () => {
    it('should produce different ciphertexts for the same plaintext', () => {
      const plaintext = 'same-plaintext';
      const encrypted1 = encryptToString(plaintext);
      const encrypted2 = encryptToString(plaintext);
      expect(encrypted1).not.toBe(encrypted2);
      // Decrypt both to verify they both work
      expect(decryptFromString(encrypted1)).toBe(plaintext);
      expect(decryptFromString(encrypted2)).toBe(plaintext);
    });

    it('should produce different iv values for each encryption', () => {
      const plaintext = 'test';
      const e1 = JSON.parse(encryptToString(plaintext));
      const e2 = JSON.parse(encryptToString(plaintext));
      expect(e1.iv).not.toBe(e2.iv);
    });
  });

  describe('key validation', () => {
    it('should reject keys that are not 256 bits', () => {
      const originalKey = process.env.TWITCH_TOKEN_ENCRYPTION_KEY;
      process.env.TWITCH_TOKEN_ENCRYPTION_KEY = 'short';
      expect(() => encrypt('test')).toThrow();
      process.env.TWITCH_TOKEN_ENCRYPTION_KEY = originalKey;
    });

    it('should reject missing key', () => {
      const originalKey = process.env.TWITCH_TOKEN_ENCRYPTION_KEY;
      delete process.env.TWITCH_TOKEN_ENCRYPTION_KEY;
      expect(() => encrypt('test')).toThrow();
      process.env.TWITCH_TOKEN_ENCRYPTION_KEY = originalKey;
    });

    it('should reject invalid base64 key', () => {
      const originalKey = process.env.TWITCH_TOKEN_ENCRYPTION_KEY;
      process.env.TWITCH_TOKEN_ENCRYPTION_KEY = '!!!not-base64!!!';
      expect(() => encrypt('test')).toThrow();
      process.env.TWITCH_TOKEN_ENCRYPTION_KEY = originalKey;
    });
  });

  describe('cross-key decryption rejection', () => {
    it('should fail to decrypt with a different key', () => {
      const originalKey = process.env.TWITCH_TOKEN_ENCRYPTION_KEY;
      const plaintext = 'test-token';
      const encrypted = encryptToString(plaintext);

      // Switch to a different key
      process.env.TWITCH_TOKEN_ENCRYPTION_KEY = generateEncryptionKey();
      expect(() => decryptFromString(encrypted)).toThrow();

      // Restore original key and verify decryption works again
      process.env.TWITCH_TOKEN_ENCRYPTION_KEY = originalKey;
      expect(decryptFromString(encrypted)).toBe(plaintext);
    });
  });
});
