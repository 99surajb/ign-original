const STORAGE_KEY = 'tr_user_interests';

export interface InterestProfile {
  scores: Record<string, number>;
  recentPaths: string[];
}

function readProfile(): InterestProfile {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        scores: parsed?.scores && typeof parsed.scores === 'object' ? parsed.scores : {},
        recentPaths: Array.isArray(parsed?.recentPaths) ? parsed.recentPaths : [],
      };
    }
  } catch {
    // Ignore storage errors
  }
  return { scores: {}, recentPaths: [] };
}

function writeProfile(profile: InterestProfile): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage errors
  }
}

export function recordInterest(topic: string, weight = 1): void {
  const clean = topic.trim().toLowerCase();
  if (!clean || clean === 'all') return;
  const profile = readProfile();
  profile.scores[clean] = (profile.scores[clean] || 0) + weight;
  writeProfile(profile);
}

export function trackPageVisit(pathname: string): void {
  const profile = readProfile();
  const seg = pathname.split('/').filter(Boolean)[0]?.toLowerCase();
  const map: Record<string, string> = {
    gaming: 'gaming',
    games: 'gaming',
    reviews: 'reviews',
    guides: 'guides',
    anime: 'anime',
    comics: 'comics',
    movies: 'movies',
    tv: 'tv',
    esports: 'esports',
    tech: 'tech',
    videos: 'videos',
    person: 'movies',
  };
  if (seg && map[seg]) {
    profile.scores[map[seg]] = (profile.scores[map[seg]] || 0) + 1;
  }
  profile.recentPaths = [pathname, ...profile.recentPaths.filter((p) => p !== pathname)].slice(0, 12);
  writeProfile(profile);
}

export function getTopInterests(limit = 4): string[] {
  const profile = readProfile();
  return Object.entries(profile.scores)
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([k]) => k);
}
