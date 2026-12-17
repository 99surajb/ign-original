import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { getTopInterests, trackPageVisit } from '@/lib/personalization';

type DepthMode = 'basic' | 'standard' | 'advanced';

interface AssistantReply {
  answer: string;
  bullets: string[];
  suggestedFollowUps: string[];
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
      const rootText = document.querySelector('#root')?.textContent || '';
      const res = await fetch('/api/v1/ai/page-assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          path: pathname,
          title: document.title,
          pageText: rootText.slice(0, 4000),
          question: customQuestion ?? question,
          mode: targetMode,
          interests: getTopInterests(4),
        }),
      });
      const data = await res.json();
      setReply({
        answer: data?.answer || '',
        bullets: Array.isArray(data?.bullets) ? data.bullets : [],
        suggestedFollowUps: Array.isArray(data?.suggestedFollowUps) ? data.suggestedFollowUps : [],
      });
    } catch {
      setReply({
        answer: 'Could not reach TORN RING AI right now. Please try again.',
        bullets: [],
        suggestedFollowUps: [],
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Floating Trigger Button on Every Route */}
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
        style={{
          position: 'fixed',
          bottom: '20px',
          right: '20px',
          zIndex: 60,
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          padding: '10px 16px',
          borderRadius: '999px',
          border: '1px solid rgba(255,255,255,0.18)',
          background: 'linear-gradient(135deg, #bf1313 0%, #8b0c0c 100%)',
          color: '#ffffff',
          fontSize: '13px',
          fontWeight: 800,
          cursor: 'pointer',
          boxShadow: '0 8px 24px rgba(0,0,0,0.45)',
        }}
      >
        <span>✦</span>
        <span>Ask TORN RING</span>
      </button>

      {/* Slide-Over AI Drawer */}
      {open && (
        <div
          style={{
            position: 'fixed',
            bottom: '74px',
            right: '16px',
            left: 'auto',
            width: 'min(420px, calc(100vw - 32px))',
            maxHeight: '75vh',
            zIndex: 60,
            background: 'var(--bg-surface)',
            border: '1px solid var(--border-primary)',
            borderRadius: '16px',
            boxShadow: '0 16px 48px rgba(0,0,0,0.65)',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
          }}
        >
          {/* Header */}
          <div style={{ padding: '14px 16px', borderBottom: '1px solid var(--border-primary)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'rgba(191,19,19,0.08)' }}>
            <div>
              <div style={{ fontSize: '12px', fontWeight: 900, color: 'var(--color-primary)', letterSpacing: '0.06em' }}>
                ✦ ASK TORN RING AI
              </div>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                Context: {pathname}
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

          {/* Depth Mode Selector (Basic <-> Standard <-> Advanced) */}
          <div style={{ padding: '10px 16px', borderBottom: '1px solid var(--border-primary)', display: 'flex', gap: '6px', flexWrap: 'wrap', alignItems: 'center' }}>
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
                  padding: '4px 10px',
                  borderRadius: '999px',
                  border: '1px solid var(--border-primary)',
                  background: mode === m ? 'var(--color-primary)' : 'var(--bg-tertiary)',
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
                  <span key={tag} style={{ fontSize: '10px', padding: '2px 8px', borderRadius: '999px', background: 'var(--bg-tertiary)', color: 'var(--text-primary)', fontWeight: 600, textTransform: 'uppercase' }}>
                    {tag}
                  </span>
                ))}
              </div>
            )}

            {loading ? (
              <div style={{ fontSize: '13px', color: 'var(--text-muted)', padding: '16px 0' }}>
                Analyzing this page with TORN RING AI...
              </div>
            ) : reply ? (
              <>
                <p style={{ fontSize: '13px', color: 'var(--text-primary)', lineHeight: 1.6, margin: 0 }}>
                  {reply.answer}
                </p>
                {reply.bullets.length > 0 && (
                  <ul style={{ margin: 0, paddingLeft: '18px', display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '12px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                    {reply.bullets.map((b, i) => (
                      <li key={i}>{b}</li>
                    ))}
                  </ul>
                )}
                {reply.suggestedFollowUps.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginTop: '4px' }}>
                    {reply.suggestedFollowUps.map((f, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => {
                          setQuestion(f);
                          void askAssistant(f);
                        }}
                        style={{ textAlign: 'left', padding: '7px 10px', borderRadius: '8px', border: '1px solid var(--border-primary)', background: 'var(--bg-tertiary)', color: 'var(--text-primary)', fontSize: '11px', fontWeight: 600, cursor: 'pointer' }}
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
            style={{ padding: '10px 12px', borderTop: '1px solid var(--border-primary)', display: 'flex', gap: '8px' }}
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
