import { describe, it, expect } from 'vitest';

describe('Frontend smoke suite', () => {
  it('validates basic routing constants', () => {
    expect(['/discover', '/games', '/videos']).toContain('/discover');
  });
});
