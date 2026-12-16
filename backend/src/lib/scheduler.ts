import { discoverContent } from './discovery-engine';
import { persistDiscoveredArticles } from './article-store';

let isRunning = false;
let timer: ReturnType<typeof setInterval> | null = null;

async function runIngestionCycle(): Promise<void> {
  if (isRunning) return;
  isRunning = true;
  try {
    const result = await discoverContent({ region: 'IN', category: 'all', page: 1, limit: 20 });
    await persistDiscoveredArticles(result.items);
  } catch (err: any) {
    console.warn('[scheduler] Autonomous ingestion cycle failed:', err?.message);
  } finally {
    isRunning = false;
  }
}

/**
 * Start background content ingestion on a fixed interval (default 15 min)
 * so the blog stays fresh autonomously without manual triggers.
 */
export function startAutonomousScheduler(intervalMs = 15 * 60 * 1000): void {
  if (timer) return;
  // Delay initial run slightly so server startup is never blocked
  setTimeout(() => {
    void runIngestionCycle();
  }, 10_000);
  timer = setInterval(() => {
    void runIngestionCycle();
  }, intervalMs);
}
