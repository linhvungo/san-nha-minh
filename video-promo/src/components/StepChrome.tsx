import React from 'react';
import { Easing, interpolate, useCurrentFrame } from 'remotion';
import { THEME } from '../theme';

function splitSentences(text: string): string[] {
  // Split Vietnamese narration into natural subtitle chunks (max ~85 chars per cue)
  const rawSentences = text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const chunks: string[] = [];
  for (const s of rawSentences) {
    if (s.length <= 92) {
      chunks.push(s);
      continue;
    }
    const parts = s.split(/,\s+/);
    let cur = '';
    for (let i = 0; i < parts.length; i++) {
      const seg = i < parts.length - 1 ? parts[i] + ',' : parts[i];
      if (!cur) {
        cur = seg;
      } else if ((cur + ' ' + seg).length <= 92) {
        cur += ' ' + seg;
      } else {
        chunks.push(cur);
        cur = seg;
      }
    }
    if (cur) chunks.push(cur);
  }
  return chunks;
}

export const StepChrome: React.FC<{
  stepBadge: string;
  title: string;
  voiceText: string;
  durationInFrames: number;
  audioDurationFrames: number;
  globalProgress: number; // 0..1 across entire video
  showSubtitles?: boolean;
  hideBadge?: boolean;
}> = ({
  stepBadge,
  title,
  voiceText,
  durationInFrames,
  audioDurationFrames,
  globalProgress,
  showSubtitles = true,
  hideBadge = false,
}) => {
  const frame = useCurrentFrame();

  const badgeIn = interpolate(frame, [0, 14], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const badgeOut = interpolate(frame, [durationInFrames - 12, durationInFrames], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Compute proportional sentence subtitle cue aligned to audio duration
  const chunks = React.useMemo(() => splitSentences(voiceText), [voiceText]);
  const totalChars = React.useMemo(() => chunks.reduce((acc, c) => acc + c.length, 0) || 1, [chunks]);

  let activeChunk = '';
  let chunkOpacity = 0;
  if (showSubtitles && chunks.length > 0 && frame >= 6 && frame <= audioDurationFrames + 12) {
    const startOffset = 8;
    const span = Math.max(30, audioDurationFrames - 6);
    let cursor = startOffset;
    for (let i = 0; i < chunks.length; i++) {
      const len = Math.max(20, Math.round((chunks[i].length / totalChars) * span));
      const end = i === chunks.length - 1 ? startOffset + span + 10 : cursor + len;
      if (frame >= cursor && frame <= end) {
        activeChunk = chunks[i];
        const fadeIn = interpolate(frame, [cursor, cursor + 6], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
        const fadeOut = interpolate(frame, [end - 6, end], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
        chunkOpacity = Math.min(fadeIn, fadeOut);
        break;
      }
      cursor = end;
    }
  }

  return (
    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 40 }}>
      {/* Top-Left Step Header Pill */}
      {!hideBadge && (
        <div
          style={{
            position: 'absolute',
            top: 26,
            left: 32,
            display: 'flex',
            alignItems: 'center',
            gap: 14,
            padding: '10px 22px 10px 12px',
            borderRadius: 999,
            background: 'rgba(15, 23, 42, 0.86)',
            border: '1.5px solid rgba(255, 255, 255, 0.16)',
            boxShadow: '0 14px 36px rgba(15, 23, 42, 0.28)',
            opacity: badgeIn * badgeOut,
            transform: `translateY(${(1 - badgeIn) * -14}px)`,
          }}
        >
          <span
            style={{
              padding: '6px 14px',
              borderRadius: 999,
              background: `linear-gradient(135deg, ${THEME.brand}, ${THEME.brandBright})`,
              color: '#ffffff',
              fontFamily: THEME.fontDisplay,
              fontSize: 18,
              fontWeight: 800,
              letterSpacing: '0.06em',
              whiteSpace: 'nowrap',
            }}
          >
            {stepBadge}
          </span>
          <span
            style={{
              color: '#f8fafc',
              fontFamily: THEME.fontDisplay,
              fontSize: 22,
              fontWeight: 600,
              whiteSpace: 'nowrap',
            }}
          >
            {title}
          </span>
        </div>
      )}

      {/* Bottom Vietnamese Subtitle Pill (high-contrast Q11 >= 34px readability) */}
      {showSubtitles && activeChunk && (
        <div
          style={{
            position: 'absolute',
            left: 110,
            right: 110,
            bottom: 34,
            display: 'flex',
            justifyContent: 'center',
            opacity: chunkOpacity,
          }}
        >
          <div
            style={{
              maxWidth: 1480,
              padding: '14px 30px',
              borderRadius: 18,
              background: 'rgba(11, 23, 20, 0.88)',
              border: '1.5px solid rgba(16, 185, 129, 0.35)',
              boxShadow: '0 16px 40px rgba(0, 0, 0, 0.35)',
              color: '#ffffff',
              fontFamily: THEME.fontBody,
              fontSize: 34,
              lineHeight: 1.38,
              fontWeight: 600,
              textAlign: 'center',
              letterSpacing: '-0.005em',
            }}
          >
            {activeChunk}
          </div>
        </div>
      )}

      {/* Ultra-slim Global Chapter Progress Bar */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          height: 6,
          background: 'rgba(15, 23, 42, 0.14)',
        }}
      >
        <div
          style={{
            height: '100%',
            width: `${Math.min(100, Math.max(0, globalProgress * 100))}%`,
            background: `linear-gradient(90deg, ${THEME.brand}, ${THEME.brandBright})`,
          }}
        />
      </div>
    </div>
  );
};
