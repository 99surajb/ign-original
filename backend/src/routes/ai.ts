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
