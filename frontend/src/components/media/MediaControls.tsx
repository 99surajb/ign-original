interface MediaControlsProps {
  isPlaying: boolean;
  onTogglePlay: () => void;
  duration?: number;
  currentTime?: number;
  onSeek?: (time: number) => void;
  volume?: number;
  onVolumeChange?: (volume: number) => void;
}

export function MediaControls({
  isPlaying,
  onTogglePlay,
  duration,
  currentTime,
  onSeek,
  volume,
  onVolumeChange,
}: MediaControlsProps) {
  const formatTime = (seconds?: number) => {
    if (!seconds) return '0:00';
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div
      className="media-controls"
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 'var(--space-4)',
        padding: 'var(--space-3) var(--space-4)',
        backgroundColor: 'rgba(0, 0, 0, 0.6)',
        borderTop: '1px solid var(--border-primary)',
        color: 'var(--text-primary)',
      }}
    >
      <button
        type="button"
        onClick={onTogglePlay}
        style={{
          background: 'none',
          border: 'none',
          color: 'inherit',
          cursor: 'pointer',
          fontSize: 'var(--text-xl)',
          padding: 'var(--space-1)',
        }}
        aria-label={isPlaying ? 'Pause' : 'Play'}
      >
        {isPlaying ? '⏸' : '▶'}
      </button>

      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', flex: 1, minWidth: 0 }}>
        <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', minWidth: '3rem' }}>
          {formatTime(currentTime)}
        </span>
        <input
          type="range"
          min="0"
          max={duration || 100}
          value={currentTime || 0}
          onChange={(e) => onSeek?.(parseFloat(e.target.value))}
          style={{
            flex: 1,
            accentColor: 'var(--color-primary)',
            cursor: 'pointer',
          }}
        />
        <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)', minWidth: '3rem' }}>
          {formatTime(duration)}
        </span>
      </div>

      {volume !== undefined && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
          <span style={{ fontSize: 'var(--text-sm)', color: 'var(--text-muted)' }}>{'🔊'}</span>
          <input
            type="range"
            min="0"
            max="1"
            step="0.1"
            value={volume}
            onChange={(e) => onVolumeChange?.(parseFloat(e.target.value))}
            style={{ width: '80px', accentColor: 'var(--color-primary)' }}
          />
        </div>
      )}
    </div>
  );
}

MediaControls.displayName = 'MediaControls';
