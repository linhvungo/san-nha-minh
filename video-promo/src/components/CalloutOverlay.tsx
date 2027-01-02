import React from 'react';
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { THEME } from '../theme';

export type SpotlightSpec = {
  x: number;
  y: number;
  w: number;
  h: number;
  startFrame: number;
  endFrame: number;
  label?: string;
  color?: string;
  radius?: number;
};

export type CursorKey = {
  frame: number;
  x: number;
  y: number;
  click?: boolean;
};

export const SpotlightBox: React.FC<{ spec: SpotlightSpec }> = ({ spec }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (frame < spec.startFrame || frame > spec.endFrame + 10) return null;

  const enter = spring({
    frame: frame - spec.startFrame,
    fps,
    config: { damping: 16, stiffness: 180 },
  });
  const exit = interpolate(frame, [spec.endFrame - 8, spec.endFrame + 6], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const pulse = 0.5 + 0.5 * Math.sin((frame - spec.startFrame) * 0.18);
  const color = spec.color ?? THEME.brandBright;
  const radius = spec.radius ?? 16;

  return (
    <div
      style={{
        position: 'absolute',
        left: spec.x,
        top: spec.y,
        width: spec.w,
        height: spec.h,
        borderRadius: radius,
        border: `4px solid ${color}`,
        boxShadow: `0 0 0 ${4 + pulse * 6}px ${color}33, 0 12px 28px rgba(15, 23, 42, 0.22)`,
        opacity: enter * exit,
        transform: `scale(${0.96 + 0.04 * enter})`,
        pointerEvents: 'none',
        zIndex: 25,
      }}
    >
      {spec.label && (
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: -46,
            padding: '6px 16px',
            borderRadius: 10,
            background: color,
            color: '#ffffff',
            fontFamily: THEME.fontDisplay,
            fontSize: 22,
            fontWeight: 700,
            whiteSpace: 'nowrap',
            boxShadow: '0 8px 20px rgba(0, 0, 0, 0.22)',
          }}
        >
          {spec.label}
        </div>
      )}
    </div>
  );
};

export const AnimatedCursor: React.FC<{ keys: CursorKey[] }> = ({ keys }) => {
  const frame = useCurrentFrame();
  if (!keys.length || frame < keys[0].frame) return null;

  let a = keys[0];
  let b = keys[keys.length - 1];
  for (let i = 0; i < keys.length - 1; i++) {
    if (frame >= keys[i].frame && frame <= keys[i + 1].frame) {
      a = keys[i];
      b = keys[i + 1];
      break;
    }
  }

  const t =
    a.frame === b.frame
      ? 1
      : interpolate(frame, [a.frame, b.frame], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: Easing.bezier(0.35, 0, 0.2, 1),
        });

  const x = a.x + (b.x - a.x) * t;
  const y = a.y + (b.y - a.y) * t;

  // Check for click ripple near any click keyframe
  let rippleT = -1;
  for (const k of keys) {
    if (k.click && frame >= k.frame && frame <= k.frame + 18) {
      rippleT = (frame - k.frame) / 18;
      break;
    }
  }

  const fadeOut = interpolate(
    frame,
    [keys[keys.length - 1].frame + 18, keys[keys.length - 1].frame + 30],
    [1, 0],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
  );

  if (fadeOut <= 0.01) return null;

  const scaleClick = rippleT >= 0 && rippleT < 0.35 ? 0.86 : 1;

  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        pointerEvents: 'none',
        zIndex: 35,
        opacity: fadeOut,
      }}
    >
      {rippleT >= 0 && (
        <div
          style={{
            position: 'absolute',
            left: -24,
            top: -24,
            width: 48,
            height: 48,
            borderRadius: '50%',
            border: `4px solid ${THEME.brandBright}`,
            transform: `scale(${0.4 + rippleT * 1.4})`,
            opacity: 1 - rippleT,
          }}
        />
      )}
      <svg
        width="34"
        height="34"
        viewBox="0 0 28 28"
        style={{
          transform: `scale(${scaleClick})`,
          filter: 'drop-shadow(0 5px 10px rgba(0,0,0,0.35))',
        }}
      >
        <path
          d="M4 3L22 14.5L14 16.5L10.5 24.5L4 3Z"
          fill="#0f172a"
          stroke="#ffffff"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
};
