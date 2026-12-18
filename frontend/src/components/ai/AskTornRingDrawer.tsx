import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { getTopInterests, trackPageVisit } from '@/lib/personalization';

type DepthMode = 'basic' | 'standard' | 'advanced';

interface WebLink {
  title: string;
  url: string;
  source: string;
}

interface AssistantReply {
  answer: string;
  bullets: string[];
  webLinks: WebLink[];
  suggestedFollowUps: string[];
}

function extractPageContext(): { items: string[]; pageSummary: string } {
  const mainEl = document.querySelector('main') || document.body;
  const nodes = mainEl.querySelectorAll('h1, h2, h3, article a, article h4');
  const seen = new Set<string>();
  const items: string[] = [];

  nodes.forEach((el) => {
    const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
    if (
      txt.length >= 10 &&
      txt.length <= 160 &&
      !/^(view all|load more|see more|all videos|sign in|read more)/i.test(txt) &&
      !seen.has(txt)
    ) {
      seen.add(txt);
      items.push(txt);
    }
  });

  const paragraphs = Array.from(mainEl.querySelectorAll('p'))
    .map((p) => (p.textContent || '').replace(/\s+/g, ' ').trim())
    .filter((t) => t.length >= 30)
    .slice(0, 4)
    .join(' ');

  return { items: items.slice(0, 12), pageSummary: paragraphs.slice(0, 1600) };
}

export function AskTornRingDrawer() {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<DepthMode>('standard');
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [reply, setReply] = useState<AssistantReply | null>(null);
  const [interests, setInterests] = useState<string[]>([]);

  useEffect(() => {
    trackPageVisit(pathname);
    setInterests(getTopInterests(4));
    setReply(null);
  }, [pathname]);

  const askAssistant = async (customQuestion?: string, targetMode = mode) => {
    setLoading(true);
    try {
      const { items, pageSummary } = extractPageContext();
      const res = await fetch('/api/v1/ai/page-assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          path: pathname,
          title: document.title,
          items,
          pageSummary,
          question: customQuestion ?? question,
          mode: targetMode,
          interests: getTopInterests(4),
        }),
      });
      const data = await res.json();
      setReply({
        answer: data?.answer || '',
        bullets: Array.isArray(data?.bullets) ? data.bullets.slice(0, 3) : [],
        webLinks: Array.isArray(data?.webLinks) ? data.webLinks : [],
        suggestedFollowUps: Array.isArray(data?.suggestedFollowUps) ? data.suggestedFollowUps : [],
      });
    } catch {
      setReply({
        answer: 'Could not reach TORN RING AI right now. Please try again.',
        bullets: [],
        webLinks: [],
        suggestedFollowUps: [],
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          const next = !open;
          setOpen(next);
          if (next && !reply) {
            void askAssistant('');
          }
        }}
        aria-label="Open Ask TORN RING AI Assistant"
        className="ask-torn-ring-fab"
        style={{
          position: 'fixed',
          bottom: '20px',
          right: '20px',
          zIndex: 60,
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          padding: '10px 18px',
          borderRadius: '999px',
          border: '1px solid rgba(255,95,95,0.45)',
          background: 'linear-gradient(135deg, #cf1717 0%, #7d0b0b 100%)',
          color: '#ffffff',
          fontSize: '13px',
          fontWeight: 800,
          cursor: 'pointer',
          boxShadow: '0 0 24px rgba(191,19,19,0.55), 0 8px 20px rgba(0,0,0,0.45)',
        }}
      >
        <span>✦</span>
        <span className="ask-torn-ring-label">Ask TORN RING</span>
      </button>

      {open && (
        <div
          style={{
            position: 'fixed',
            bottom: '74px',
            right: '16px',
            width: 'min(430px, calc(100vw - 32px))',
            maxHeight: '78vh',
            zIndex: 60,
            background: 'linear-gradient(180deg, rgba(18,18,28,0.98) 0%, rgba(11,11,18,0.99) 100%)',
            border: '1px solid rgba(229, 9, 20, 0.4)',
            borderRadius: '18px',
            boxShadow: '0 0 36px rgba(191, 19, 19, 0.22), 0 20px 50px rgba(0,0,0,0.75)',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
          }}
        >
          {/* Header */}
          <div style={{ padding: '14px 16px', borderBottom: '1px solid rgba(255,255,255,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'rgba(191,19,19,0.1)' }}>
            <div>
              <div style={{ fontSize: '12px', fontWeight: 900, color: '#ff4d4d', letterSpacing: '0.08em' }}>
                ✦ ASK TORN RING AI
              </div>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                Viewing: {pathname}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', fontSize: '16px', cursor: 'pointer', padding: '4px 8px' }}
            >
              ✕
            </button>
          </div>

          {/* Depth Mode Selector */}
          <div style={{ padding: '10px 16px', borderBottom: '1px solid rgba(255,255,255,0.06)', display: 'flex', gap: '6px', flexWrap: 'wrap', alignItems: 'center' }}>
            <span style={{ fontSize: '10px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginRight: '4px' }}>
              Depth:
            </span>
            {(['basic', 'standard', 'advanced'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setMode(m);
                  void askAssistant(question || '', m);
                }}
                style={{
                  padding: '4px 11px',
                  borderRadius: '999px',
                  border: `1px solid ${mode === m ? 'rgba(255,77,77,0.7)' : 'var(--border-primary)'}`,
                  background: mode === m ? 'var(--color-primary)' : 'rgba(255,255,255,0.04)',
                  color: mode === m ? '#fff' : 'var(--text-secondary)',
                  fontSize: '11px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  textTransform: 'capitalize',
                }}
              >
                {m}
              </button>
            ))}
          </div>

          {/* Body */}
          <div style={{ padding: '14px 16px', overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {interests.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' }}>
                <span style={{ fontSize: '10px', color: 'var(--text-muted)', fontWeight: 700 }}>FOR YOU:</span>
                {interests.map((tag) => (
                  <span key={tag} style={{ fontSize: '10px', padding: '2px 8px', borderRadius: '999px', background: 'rgba(255,255,255,0.06)', color: 'var(--text-primary)', fontWeight: 600, textTransform: 'uppercase' }}>
                    {tag}
                  </span>
                ))}
              </div>
            )}

            {loading ? (
              <div style={{ padding: '18px', borderRadius: '12px', border: '1px solid rgba(229,9,20,0.35)', background: 'rgba(229,9,20,0.06)', fontSize: '13px', color: 'var(--text-secondary)' }}>
                Analyzing page highlights &amp; fetching related web articles...
              </div>
            ) : reply ? (
              <>
                {/* Glowing Summary Card */}
                <div style={{ padding: '14px', borderRadius: '12px', border: '1px solid rgba(229,9,20,0.4)', background: 'linear-gradient(135deg, rgba(229,9,20,0.12) 0%, rgba(255,255,255,0.03) 100%)', boxShadow: '0 0 18px rgba(229,9,20,0.12)' }}>
                  <div style={{ fontSize: '10px', fontWeight: 800, color: '#ff6b6b', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '6px' }}>
                    AI Summary
                  </div>
                  <p style={{ fontSize: '13px', color: 'var(--text-primary)', lineHeight: 1.55, margin: 0 }}>
                    {reply.answer}
                  </p>
                </div>

                {/* Crisp 2-3 Key Pointers Card */}
                {reply.bullets.length > 0 && (
                  <div style={{ padding: '14px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.03)' }}>
                    <div style={{ fontSize: '10px', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '8px' }}>
                      Key Pointers
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {reply.bullets.map((b, i) => (
                        <div key={i} style={{ display: 'flex', gap: '8px', alignItems: 'flex-start', fontSize: '12px', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                          <span style={{ color: 'var(--color-primary)', fontWeight: 900 }}>0{i + 1}</span>
                          <span>{b}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Related Internet Articles */}
                {reply.webLinks.length > 0 && (
                  <div style={{ padding: '14px', borderRadius: '12px', border: '1px solid rgba(56,189,248,0.3)', background: 'rgba(56,189,248,0.06)' }}>
                    <div style={{ fontSize: '10px', fontWeight: 800, color: '#38bdf8', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '8px' }}>
                      🌐 Read More on the Web
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {reply.webLinks.map((w, i) => (
                        <a
                          key={i}
                          href={w.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ textDecoration: 'none', padding: '8px 10px', borderRadius: '8px', background: 'rgba(0,0,0,0.28)', border: '1px solid rgba(255,255,255,0.08)', display: 'block' }}
                        >
                          <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.35 }}>
                            {w.title}
                          </div>
                          <div style={{ fontSize: '10px', color: '#38bdf8', marginTop: '3px' }}>
                            {w.source} ↗
                          </div>
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                {/* Quick Follow-ups */}
                {reply.suggestedFollowUps.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    {reply.suggestedFollowUps.map((f, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => {
                          setQuestion(f);
                          void askAssistant(f);
                        }}
                        style={{ textAlign: 'left', padding: '7px 10px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.03)', color: 'var(--text-secondary)', fontSize: '11px', fontWeight: 600, cursor: 'pointer' }}
                      >
                        ↳ {f}
                      </button>
                    ))}
                  </div>
                )}
              </>
            ) : null}
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void askAssistant(question);
            }}
            style={{ padding: '10px 12px', borderTop: '1px solid rgba(255,255,255,0.08)', display: 'flex', gap: '8px', background: 'rgba(0,0,0,0.25)' }}
          >
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask about this page or topic..."
              style={{ flex: 1, padding: '8px 12px', borderRadius: '8px', border: '1px solid var(--border-primary)', background: 'var(--bg-primary)', color: 'var(--text-primary)', fontSize: '12px' }}
            />
            <button
              type="submit"
              disabled={loading}
              style={{ padding: '8px 14px', borderRadius: '8px', border: 'none', background: 'var(--color-primary)', color: '#fff', fontSize: '12px', fontWeight: 700, cursor: 'pointer' }}
            >
              Ask
            </button>
          </form>
        </div>
      )}
    </>
  );
}
