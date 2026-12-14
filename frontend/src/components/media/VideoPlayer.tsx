import React from 'react';

interface VideoPlayerProps {
  src: string;
  poster?: string;
  title?: string;
  width?: string | number;
  height?: string | number;
  autoplay?: boolean;
  muted?: boolean;
  controls?: boolean;
  loop?: boolean;
  hls?: boolean;
}

export function VideoPlayer({
  src,
  poster,
  title,
  width = '100%',
  height = '400px',
  autoplay = false,
  muted = true,
  controls = true,
  loop = false,
  hls = false,
}: VideoPlayerProps) {
  return (
    <div
      className="video-player"
      style={{
        width,
        height,
        backgroundColor: 'var(--bg-primary)',
        borderRadius: 'var(--radius-lg)',
        overflow: 'hidden',
        position: 'relative',
        border: '1px solid var(--border-primary)',
      }}
    >
      <video
        ref={React.createRef<HTMLVideoElement>()}
        src={hls ? undefined : src}
        poster={poster}
        autoPlay={autoplay}
        muted={muted}
        controls={controls}
        loop={loop}
        playsInline
        style={{ width: '100%', height: '100%', display: 'block' }}
      >
        {hls && (
          <source src={src} type="application/vnd.apple.mpegurl" />
        )}
        {!hls && (
          <source src={src} type="video/mp4" />
        )}
        <track kind="captions" />
        Your browser does not support the video tag.
      </video>

      {hls && (
        <div
          className="video-hls-notice"
          style={{
            position: 'absolute',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.7)',
            color: 'var(--text-secondary)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 'var(--space-3)',
            fontSize: 'var(--text-sm)',
          }}
        >
          <div style={{ fontSize: '2rem' }}>{'🎥'}</div>
          <p>HLS stream - requires HLS.js player integration</p>
        </div>
      )}

      {!src && (
        <div
          className="video-placeholder"
          style={{
            width: '100%',
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--text-muted)',
          }}
        >
          <div style={{ fontSize: '3rem', marginBottom: 'var(--space-3)' }}>{'🎬'}</div>
          <p style={{ fontSize: 'var(--text-base)', fontWeight: 'var(--font-weight-medium)' }}>
            {title || 'Video Player'}
          </p>
          <p style={{ fontSize: 'var(--text-sm)' }}>Video source not configured</p>
        </div>
      )}
    </div>
  );
}

VideoPlayer.displayName = 'VideoPlayer';
