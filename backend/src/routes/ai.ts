import { Router } from 'express';

export const aiRouter = Router();

aiRouter.post('/api/v1/ai/summarize', async (req, res) => {
  const { title = '', content = '', sourceName = '' } = req.body || {};
  if (!title) {
    return res.status(400).json({ error: 'bad_request', message: 'title is required' });
  }

  const fallback = {
    keyPoints: [
      title,
      content ? content.slice(0, 140) : `Reported by ${sourceName || 'original source'}.`,
    ],
    entities: [] as string[],
    youtubeQuery: title,
  };

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return res.json(fallback);

  try {
    const prompt = `Return ONLY valid JSON (no markdown fences) with:
{
  "keyPoints": ["3 concise bullet takeaways for TORN RING readers"],
  "entities": ["1-3 famous people, companies, games, or movies mentioned"],
  "youtubeQuery": "short 3-5 word YouTube search query for this story"
}
Title: ${title}
Source: ${sourceName}
Details: ${content}`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
        signal: AbortSignal.timeout(10000),
      }
    );
    if (!response.ok) throw new Error(`Gemini HTTP ${response.status}`);
    const data: any = await response.json();
    const rawText: string = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const cleaned = rawText.replace(/```json|```/g, '').trim();
    const parsed = JSON.parse(cleaned);

    return res.json({
      keyPoints: Array.isArray(parsed?.keyPoints) && parsed.keyPoints.length ? parsed.keyPoints.slice(0, 4) : fallback.keyPoints,
      entities: Array.isArray(parsed?.entities) ? parsed.entities.slice(0, 4) : [],
      youtubeQuery: typeof parsed?.youtubeQuery === 'string' && parsed.youtubeQuery ? parsed.youtubeQuery : title,
    });
  } catch {
    return res.json(fallback);
  }
});

const personBriefCache = new Map<string, { data: any; expiresAt: number }>();

aiRouter.post('/api/v1/ai/person-brief', async (req, res) => {
  const { id = '', name = '', biography = '', knownFor = 'Acting', upcomingTitles = [] } = req.body || {};
  if (!name) {
    return res.status(400).json({ error: 'bad_request', message: 'name is required' });
  }

  const cacheKey = String(id || name).toLowerCase();
  const cached = personBriefCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return res.json(cached.data);
  }

  const sentences = String(biography || '')
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 25);

  const fallback = {
    careerBrief: sentences.slice(0, 2).join(' ') || `${name} is known for ${knownFor}.`,
    summaryPointers: sentences.slice(0, 4).length > 0
      ? sentences.slice(0, 4)
      : [`Known for ${knownFor} in film and television.`],
    milestones: [] as string[],
  };

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || !biography) {
    return res.json(fallback);
  }

  try {
    const prompt = `Return ONLY valid JSON (no markdown fences) for a TORN RING entertainment profile:
{
  "careerBrief": "2-3 crisp sentences summarizing ${name}'s career arc and signature roles for TORN RING readers",
  "summaryPointers": ["4 concise, scannable bullet-point highlights from their biography (12-22 words each)"],
  "milestones": ["2-3 short award or career milestone tags (e.g. 'Academy Award Winner', '10+ MCU Films')"]
}
Name: ${name}
Department: ${knownFor}
Upcoming: ${Array.isArray(upcomingTitles) ? upcomingTitles.slice(0, 5).join(', ') : ''}
Biography: ${String(biography).slice(0, 3500)}`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
        signal: AbortSignal.timeout(12000),
      }
    );
    if (!response.ok) throw new Error(`Gemini HTTP ${response.status}`);
    const data: any = await response.json();
    const rawText: string = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const cleaned = rawText.replace(/```json|```/g, '').trim();
    const parsed = JSON.parse(cleaned);

    const result = {
      careerBrief: typeof parsed?.careerBrief === 'string' && parsed.careerBrief ? parsed.careerBrief : fallback.careerBrief,
      summaryPointers: Array.isArray(parsed?.summaryPointers) && parsed.summaryPointers.length
        ? parsed.summaryPointers.slice(0, 5)
        : fallback.summaryPointers,
      milestones: Array.isArray(parsed?.milestones) ? parsed.milestones.slice(0, 4) : [],
    };
    personBriefCache.set(cacheKey, { data: result, expiresAt: Date.now() + 60 * 60 * 1000 });
    return res.json(result);
  } catch {
    return res.json(fallback);
  }
});

const ytSearchCache = new Map<string, { videoId: string | null; expiresAt: number }>();

aiRouter.get('/api/v1/ai/youtube', async (req, res) => {
  const q = String(req.query.q || '').trim();
  if (!q) return res.status(400).json({ error: 'bad_request', message: 'q is required' });

  const cacheKey = q.toLowerCase();
  const cached = ytSearchCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return res.json({ videoId: cached.videoId });
  }

  try {
    const r = await fetch(`https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
        'Accept-Language': 'en-US,en;q=0.9',
      },
      signal: AbortSignal.timeout(5000),
    });
    if (!r.ok) {
      return res.json({ videoId: null });
    }
    const html = await r.text();
    const match = /"videoId":"([a-zA-Z0-9_-]{11})"/.exec(html);
    const videoId = match ? match[1] : null;
    ytSearchCache.set(cacheKey, { videoId, expiresAt: Date.now() + 60 * 60 * 1000 });
    return res.json({ videoId });
  } catch {
    return res.json({ videoId: null });
  }
});

aiRouter.post('/api/v1/ai/page-assistant', async (req, res) => {
  const {
    path = '/',
    title = 'TORN RING',
    items = [],
    pageSummary = '',
    question = '',
    mode = 'standard',
    interests = [],
  } = req.body || {};

  const depthInstruction =
    mode === 'basic'
      ? 'Explain in simple, beginner-friendly language with zero jargon (ELI5 style).'
      : mode === 'advanced'
      ? 'Provide deep technical, industry, lore, or analytical insight for power users.'
      : 'Provide a crisp, scannable editorial briefing.';

  const cleanItems: string[] = (Array.isArray(items) ? items : [])
    .map((s: any) => String(s || '').replace(/\s+/g, ' ').trim())
    .filter((s: string) => s.length >= 6 && s.length <= 180)
    .slice(0, 12);

  const cleanSummary = String(pageSummary || '').replace(/\s+/g, ' ').trim().slice(0, 1800);

  // Determine search query for external related internet articles
  const seg = String(path).split('/').filter(Boolean)[0] || '';
  const searchTopic =
    (question && question.length > 3 && !/summarize|explain|deep-dive/i.test(question) ? question : '') ||
    cleanItems[0] ||
    seg ||
    'trending gaming tech movies';

  let webLinks: Array<{ title: string; url: string; source: string }> = [];
  const webLinksPromise = (async () => {
    try {
      const { fetchGoogleNews } = await import('../lib/discovery-engine');
      const query = cleanItems[0] ? cleanItems[0].split(/\s+/).slice(0, 4).join(' ') : searchTopic;
      const items = await Promise.race([
        fetchGoogleNews(
          'IN',
          ['gaming', 'tech', 'movies', 'tv', 'anime', 'esports', 'sports', 'science'].includes(seg) ? seg : undefined,
          query
        ),
        new Promise<any[]>((resolve) => setTimeout(() => resolve([]), 3500)),
      ]);
      webLinks = (items || [])
        .filter((i: any) => i.sourceUrl && i.title)
        .slice(0, 3)
        .map((i: any) => ({
          title: i.title,
          url: i.sourceUrl,
          source: i.sourceName || 'Web',
        }));
    } catch {
      // Non-fatal
    }
  })();

  const fallbackBullets = cleanItems.slice(0, 3).length > 0
    ? cleanItems.slice(0, 3)
    : [`Explore live ${seg || 'trending'} updates on TORN RING.`];

  const apiKey = process.env.GEMINI_API_KEY;
  let aiResult: { answer: string; bullets: string[]; suggestedFollowUps: string[] } | null = null;

  const aiPromise = (async () => {
    if (!apiKey) return;
    try {
      const prompt = `You are "Ask TORN RING", an intelligent AI editorial guide on a media, gaming, tech, sports, space, and entertainment platform.
Return ONLY valid JSON (no markdown fences):
{
  "answer": "1-2 crisp sentences directly answering the user or summarizing this page",
  "bullets": ["2 to 3 short, crisp, high-signal bullet pointers (max 18 words each)"],
  "suggestedFollowUps": ["3 short clickable follow-up questions relevant to this page"]
}
Mode: ${mode} — ${depthInstruction}
Current Route: ${path}
Page Title: ${title}
User Interests: ${Array.isArray(interests) && interests.length ? interests.join(', ') : 'General'}
User Question: ${question || 'Summarize the key highlights on this page in 2-3 crisp pointers.'}
Top Headlines/Items on Page:
${cleanItems.map((it, i) => `${i + 1}. ${it}`).join('\n')}
Additional Context: ${cleanSummary}`;

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
          signal: AbortSignal.timeout(8000),
        }
      );
      if (!response.ok) throw new Error(`Gemini HTTP ${response.status}`);
      const data: any = await response.json();
      const rawText: string = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      const cleaned = rawText.replace(/```json|```/g, '').trim();
      const parsed = JSON.parse(cleaned);
      aiResult = {
        answer: typeof parsed?.answer === 'string' && parsed.answer ? parsed.answer : '',
        bullets: Array.isArray(parsed?.bullets) && parsed.bullets.length ? parsed.bullets.slice(0, 3) : [],
        suggestedFollowUps:
          Array.isArray(parsed?.suggestedFollowUps) && parsed.suggestedFollowUps.length
            ? parsed.suggestedFollowUps.slice(0, 3)
            : [],
      };
    } catch {
      // Fallback handled below
    }
  })();

  await Promise.all([webLinksPromise, aiPromise]);

  return res.json({
    answer:
      aiResult?.answer ||
      (question
        ? `Here are the top highlights on ${title.replace(/\s*—.*$/, '')} for "${question}":`
        : `Live ${mode} highlights for ${path === '/' ? 'TORN RING Home' : path}:`),
    bullets: (aiResult?.bullets?.length ? aiResult.bullets : fallbackBullets).slice(0, 3),
    webLinks,
    suggestedFollowUps: aiResult?.suggestedFollowUps?.length
      ? aiResult.suggestedFollowUps
      : [
          'Summarize the top stories on this page',
          'Explain this for a beginner (Basic)',
          'Give me the deep-dive angle (Advanced)',
        ],
  });
});
