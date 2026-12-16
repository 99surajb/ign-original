import { Router } from 'express';

export const aiRouter = Router();

aiRouter.post('/api/v1/ai/summarize', async (req, res) => {
  const { title = '', content = '', sourceName = '' } = req.body || {};
  if (!title) {
    return res.status(400).json({ error: 'bad_request', message: 'title is required' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.json({
      keyPoints: [
        title,
        content ? content.slice(0, 140) : `Reported by ${sourceName || 'original source'}.`,
      ],
    });
  }

  try {
    const prompt = `Summarize this news story into 3 concise, punchy bullet points (plain text, one per line, no markdown bullets) for TORN RING readers.\nTitle: ${title}\nSource: ${sourceName}\nDetails: ${content}`;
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
    const rawText: string =
      data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const keyPoints = rawText
      .split('\n')
      .map((l) => l.replace(/^[-*•\d.)\s]+/, '').trim())
      .filter(Boolean)
      .slice(0, 4);

    return res.json({ keyPoints: keyPoints.length ? keyPoints : [title] });
  } catch {
    return res.json({
      keyPoints: [
        title,
        content ? content.slice(0, 140) : `Reported by ${sourceName || 'original source'}.`,
      ],
    });
  }
});
