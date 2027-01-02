import React from 'react';
import { AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { OUTRO_CTA, THEME } from '../theme';

const CARDS = [
  { src: 'captures/02_court_map.png', label: 'Sơ đồ sân trực quan', x: -510, y: -20, rot: -6 },
  { src: 'captures/07_booking_modal.png', label: 'Đặt sân & 50 NH VietQR', x: 0, y: -44, rot: 0 },
  { src: 'captures/19_reports_top.png', label: 'Báo cáo & Heatmap', x: 510, y: -20, rot: 6 },
];

export const OutroScene: React.FC<{
  durationInFrames: number;
}> = ({ durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const headerIn = spring({ frame, fps, config: { damping: 16, stiffness: 130 } });
  const pillarsIn = spring({ frame: Math.max(0, frame - 26), fps, config: { damping: 16, stiffness: 120 } });

  const holdFade = interpolate(frame, [durationInFrames - 18, durationInFrames], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(1200px 760px at 50% 25%, #115e59 0%, #0b2922 55%, ${THEME.bgDark} 100%)`,
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        opacity: holdFade,
      }}
    >
      {/* Top Brand Wordmark (holds cleanly per R1 & Q8) */}
      <div
        style={{
          position: 'absolute',
          top: 76,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 16,
          opacity: headerIn,
          transform: `translateY(${(1 - headerIn) * 24}px)`,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 16,
          }}
        >
          <div
            style={{
              width: 58,
              height: 58,
              borderRadius: 16,
              background: `linear-gradient(135deg, ${THEME.brand}, ${THEME.brandBright})`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff',
              fontFamily: THEME.fontDisplay,
              fontSize: 32,
              fontWeight: 800,
              boxShadow: '0 14px 36px rgba(16, 185, 129, 0.45)',
            }}
          >
            S
          </div>
          <div
            style={{
              fontFamily: THEME.fontDisplay,
              fontSize: 64,
              fontWeight: 800,
              color: '#ffffff',
              letterSpacing: '-0.02em',
            }}
          >
            Sân Trên Mây - CloudCourt
          </div>
        </div>
        <div
          style={{
            fontFamily: THEME.fontBody,
            fontSize: 32,
            fontWeight: 500,
            color: '#a7f3d0',
          }}
        >
          Quản lý sân Cầu lông &amp; Pickleball chuyên nghiệp ngay trên Google Sheets
        </div>
      </div>

      {/* Product Family Photo Collage (Q8) */}
      <div
        style={{
          position: 'relative',
          width: 1600,
          height: 340,
          marginTop: 55,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {CARDS.map((card, i) => {
          const p = spring({
            frame: Math.max(0, frame - (12 + i * 8)),
            fps,
            config: { damping: 15, stiffness: 120 },
          });
          return (
            <div
              key={card.label}
              style={{
                position: 'absolute',
                width: 470,
                borderRadius: 20,
                overflow: 'hidden',
                background: '#ffffff',
                border: '2px solid rgba(255, 255, 255, 0.25)',
                boxShadow: '0 30px 70px rgba(0, 0, 0, 0.48)',
                opacity: p,
                transform: `translate(${card.x * p}px, ${card.y + (1 - p) * 60}px) rotate(${card.rot}deg) scale(${0.86 + 0.14 * p})`,
                zIndex: i === 1 ? 5 : 2,
              }}
            >
              <Img
                src={staticFile(card.src)}
                style={{ width: 470, height: 264, objectFit: 'cover', display: 'block' }}
              />
              <div
                style={{
                  padding: '12px 18px',
                  background: '#0f172a',
                  color: '#f8fafc',
                  fontFamily: THEME.fontDisplay,
                  fontSize: 22,
                  fontWeight: 700,
                  textAlign: 'center',
                }}
              >
                {card.label}
              </div>
            </div>
          );
        })}
      </div>

      {/* Bottom 3 Core Pillars (+ Optional CTA slot ready for later) */}
      <div
        style={{
          position: 'absolute',
          bottom: 162,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 20,
          opacity: pillarsIn,
          transform: `translateY(${(1 - pillarsIn) * 20}px)`,
        }}
      >
        <div style={{ display: 'flex', gap: 22 }}>
          {[
            'Phản hồi nhanh 0ms',
            'Minh bạch từng ca trực',
            'Toàn quyền dữ liệu Google Sheets',
          ].map((pillar) => (
            <div
              key={pillar}
              style={{
                padding: '14px 28px',
                borderRadius: 999,
                background: 'rgba(16, 185, 129, 0.18)',
                border: '1.5px solid rgba(52, 211, 153, 0.45)',
                color: '#ecfdf5',
                fontFamily: THEME.fontDisplay,
                fontSize: 24,
                fontWeight: 700,
              }}
            >
              {pillar}
            </div>
          ))}
        </div>

        {OUTRO_CTA.enabled && OUTRO_CTA.contactLine && (
          <div
            style={{
              padding: '12px 28px',
              borderRadius: 14,
              background: '#ffffff',
              color: THEME.brandDark,
              fontFamily: THEME.fontDisplay,
              fontSize: 28,
              fontWeight: 800,
            }}
          >
            {OUTRO_CTA.contactLine}
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
};
