import React from 'react';
import { AbsoluteFill, Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { THEME } from '../theme';
import { PhoneMockup } from './PhoneMockup';

export const IntroScene: React.FC<{
  durationInFrames: number;
}> = ({ durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Smooth staggered reveal following aesthetic-rules R1 & Q5 (clean hero focus, hold cleanly!)
  const badgePop = spring({ frame, fps, config: { damping: 16, stiffness: 150 } });
  const titlePop = spring({ frame: Math.max(0, frame - 10), fps, config: { damping: 18, stiffness: 130 } });
  const subPop = spring({ frame: Math.max(0, frame - 22), fps, config: { damping: 18, stiffness: 120 } });
  const cardPop = spring({ frame: Math.max(0, frame - 34), fps, config: { damping: 16, stiffness: 100 } });
  const phonePop = spring({ frame: Math.max(0, frame - 48), fps, config: { damping: 16, stiffness: 110 } });

  const gentleDrift = interpolate(frame, [0, durationInFrames], [0, -18], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const cardTilt = interpolate(frame, [34, durationInFrames], [10, 4], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const fadeOut = interpolate(frame, [durationInFrames - 14, durationInFrames], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(1200px 700px at 78% 35%, #134e4a 0%, #0b2922 52%, ${THEME.bgDark} 100%)`,
        overflow: 'hidden',
        opacity: fadeOut,
      }}
    >
      {/* Subtle badminton court line-art backdrop */}
      <svg
        width="1920"
        height="1080"
        viewBox="0 0 1920 1080"
        style={{ position: 'absolute', inset: 0, opacity: 0.08 }}
      >
        <rect x="120" y="90" width="1680" height="900" fill="none" stroke="#34d399" strokeWidth="4" />
        <line x1="960" y1="90" x2="960" y2="990" stroke="#34d399" strokeWidth="4" strokeDasharray="16 12" />
        <line x1="120" y1="210" x2="1800" y2="210" stroke="#34d399" strokeWidth="3" />
        <line x1="120" y1="870" x2="1800" y2="870" stroke="#34d399" strokeWidth="3" />
        <line x1="560" y1="90" x2="560" y2="990" stroke="#34d399" strokeWidth="3" />
        <line x1="1360" y1="90" x2="1360" y2="990" stroke="#34d399" strokeWidth="3" />
      </svg>

      {/* Left Column: Brand & Hero Typography */}
      <div
        style={{
          position: 'absolute',
          left: 88,
          top: 130,
          width: 790,
          display: 'flex',
          flexDirection: 'column',
          gap: 26,
        }}
      >
        {/* Brand Pill */}
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 14,
            alignSelf: 'flex-start',
            padding: '10px 22px 10px 12px',
            borderRadius: 999,
            background: 'rgba(16, 185, 129, 0.16)',
            border: '1.5px solid rgba(52, 211, 153, 0.45)',
            opacity: badgePop,
            transform: `translateY(${(1 - badgePop) * 20}px)`,
          }}
        >
          <div
            style={{
              width: 38,
              height: 38,
              borderRadius: 12,
              background: `linear-gradient(135deg, ${THEME.brand}, ${THEME.brandBright})`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#fff',
              fontSize: 22,
              fontWeight: 800,
              fontFamily: THEME.fontDisplay,
            }}
          >
            S
          </div>
          <span
            style={{
              color: '#a7f3d0',
              fontFamily: THEME.fontDisplay,
              fontSize: 22,
              fontWeight: 700,
              letterSpacing: '0.04em',
            }}
          >
            GOOGLE SHEETS WEBAPP · KHÔNG PHÍ THÁNG
          </span>
        </div>

        {/* Main Hero Title */}
        <div
          style={{
            fontFamily: THEME.fontDisplay,
            fontSize: 72,
            lineHeight: 1.12,
            fontWeight: 800,
            color: '#ffffff',
            letterSpacing: '-0.02em',
            opacity: titlePop,
            transform: `translateY(${(1 - titlePop) * 28}px)`,
          }}
        >
          Quản Lý Sân Cầu Lông
          <br />
          <span style={{ color: '#34d399' }}>&amp; Pickleball</span>
          <br />
          Không Sót Một Đồng
        </div>

        {/* Subtitle */}
        <div
          style={{
            fontFamily: THEME.fontBody,
            fontSize: 32,
            lineHeight: 1.45,
            fontWeight: 500,
            color: '#cbd5e1',
            opacity: subPop,
            transform: `translateY(${(1 - subPop) * 20}px)`,
          }}
        >
          Trọn bộ <strong style={{ color: '#ffffff' }}>9 bước vận hành thực tế</strong> trên{' '}
          <strong style={{ color: '#6ee7b7' }}>Sân Trên Mây - CloudCourt</strong>: đặt sân 0ms, 50 ngân hàng
          VietQR, chia tiền nhóm, kéo-thả lịch &amp; đồng bộ đa thiết bị.
        </div>

        {/* 3 Feature Chips */}
        <div
          style={{
            display: 'flex',
            gap: 16,
            marginTop: 8,
            opacity: subPop,
            transform: `translateY(${(1 - subPop) * 16}px)`,
          }}
        >
          {['9 Bước Vận Hành', '50 Ngân Hàng VietQR', 'Máy Tính & Điện Thoại'].map((label) => (
            <div
              key={label}
              style={{
                padding: '12px 20px',
                borderRadius: 14,
                background: 'rgba(255, 255, 255, 0.08)',
                border: '1px solid rgba(255, 255, 255, 0.16)',
                color: '#f8fafc',
                fontFamily: THEME.fontDisplay,
                fontSize: 22,
                fontWeight: 600,
              }}
            >
              {label}
            </div>
          ))}
        </div>
      </div>

      {/* Right Column: 2.5D Real Desktop Dashboard + Mobile Phone Device Stack */}
      <div
        style={{
          position: 'absolute',
          right: 72,
          top: 135 + gentleDrift,
          width: 930,
          height: 760,
          perspective: 1800,
        }}
      >
        {/* Main Desktop WebApp Frame */}
        <div
          style={{
            position: 'absolute',
            right: 40,
            top: 20,
            width: 870,
            borderRadius: 24,
            overflow: 'hidden',
            background: '#ffffff',
            border: '2px solid rgba(255,255,255,0.22)',
            boxShadow: '0 40px 90px rgba(0, 0, 0, 0.55)',
            opacity: cardPop,
            transform: `translateY(${(1 - cardPop) * 48}px) rotateY(-${cardTilt}deg) rotateX(3deg)`,
          }}
        >
          {/* Browser Chrome Dots */}
          <div
            style={{
              height: 36,
              background: '#f1f5f9',
              borderBottom: '1px solid #e2e8f0',
              display: 'flex',
              alignItems: 'center',
              padding: '0 16px',
              gap: 8,
            }}
          >
            <span style={{ width: 11, height: 11, borderRadius: '50%', background: '#f87171' }} />
            <span style={{ width: 11, height: 11, borderRadius: '50%', background: '#fbbf24' }} />
            <span style={{ width: 11, height: 11, borderRadius: '50%', background: '#34d399' }} />
            <span
              style={{
                marginLeft: 14,
                fontFamily: THEME.fontMono,
                fontSize: 13,
                color: '#64748b',
              }}
            >
              Sân Trên Mây - CloudCourt · Google Sheets WebApp
            </span>
          </div>
          <Img
            src={staticFile('captures/02_court_map.png')}
            style={{ width: 870, height: 489, objectFit: 'cover', display: 'block' }}
          />
        </div>

        {/* Floating Mobile Phone Mockup in Foreground */}
        <div
          style={{
            position: 'absolute',
            left: -10,
            bottom: 30,
            opacity: phonePop,
            transform: `translateY(${(1 - phonePop) * 70}px) rotate(-3deg)`,
          }}
        >
          <PhoneMockup src="captures/24_mobile_court_map.png" width={235} />
        </div>
      </div>
    </AbsoluteFill>
  );
};
