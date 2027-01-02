import React from 'react';
import {
  AbsoluteFill,
  Easing,
  Img,
  OffthreadVideo,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { CamKey, PageCam } from '../lib/PageCam';
import { AnimatedCursor, CursorKey, SpotlightBox, SpotlightSpec } from './CalloutOverlay';
import { PhoneMockup } from './PhoneMockup';
import { THEME } from '../theme';

export type BeatSpec = {
  /** Fraction of scene duration where this beat starts (0..1) */
  startPct: number;
  /** Fraction of scene duration where this beat ends (0..1) */
  endPct: number;
  kind: 'page' | 'clip' | 'mobile_split' | 'role_compare';
  src: string;
  mobileSrc?: string;
  mobileLabel?: string;
  /** Relative camera keyframes with `pct` in 0..1 of THIS beat's duration */
  cam?: Array<{
    pct: number;
    cx: number;
    cy: number;
    zoom: number;
    rotX?: number;
    rotY?: number;
    rotZ?: number;
  }>;
  spotlights?: Array<{
    x: number;
    y: number;
    w: number;
    h: number;
    startPct: number;
    endPct: number;
    label?: string;
    color?: string;
  }>;
  cursor?: Array<{
    pct: number;
    x: number;
    y: number;
    click?: boolean;
  }>;
  /** Optional feature callout badge shown on top-right during this beat */
  callout?: {
    title: string;
    detail: string;
    accent?: string;
  };
};

const BeatRenderer: React.FC<{
  beat: BeatSpec;
  beatDuration: number;
  isFirst: boolean;
}> = ({ beat, beatDuration, isFirst }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const fadeIn = isFirst
    ? interpolate(frame, [0, 10], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
    : interpolate(frame, [0, 12], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  const calloutIn = spring({
    frame: Math.max(0, frame - 10),
    fps,
    config: { damping: 16, stiffness: 140 },
  });

  const camKeys: CamKey[] = (
    beat.cam && beat.cam.length > 0
      ? beat.cam
      : [
          { pct: 0, cx: 960, cy: 540, zoom: 1.0 },
          { pct: 1, cx: 960, cy: 540, zoom: 1.04 },
        ]
  ).map((k) => ({
    frame: Math.round(k.pct * beatDuration),
    cx: k.cx,
    cy: k.cy,
    zoom: k.zoom,
    rotX: k.rotX,
    rotY: k.rotY,
    rotZ: k.rotZ,
  }));

  const spots: SpotlightSpec[] = (beat.spotlights ?? []).map((s) => ({
    x: s.x,
    y: s.y,
    w: s.w,
    h: s.h,
    startFrame: Math.round(s.startPct * beatDuration),
    endFrame: Math.round(s.endPct * beatDuration),
    label: s.label,
    color: s.color,
  }));

  const cursorKeys: CursorKey[] = (beat.cursor ?? []).map((c) => ({
    frame: Math.round(c.pct * beatDuration),
    x: c.x,
    y: c.y,
    click: c.click,
  }));

  return (
    <AbsoluteFill style={{ opacity: fadeIn }}>
      {beat.kind === 'page' && (
        <PageCam src={beat.src} keys={camKeys} bgColor={THEME.bgCanvas}>
          {spots.map((sp, idx) => (
            <SpotlightBox key={idx} spec={sp} />
          ))}
          {cursorKeys.length > 0 && <AnimatedCursor keys={cursorKeys} />}
        </PageCam>
      )}

      {beat.kind === 'clip' && (
        <AbsoluteFill style={{ backgroundColor: THEME.bgCanvas, overflow: 'hidden' }}>
          <OffthreadVideo
            src={staticFile(beat.src)}
            muted
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        </AbsoluteFill>
      )}

      {beat.kind === 'role_compare' && (
        <AbsoluteFill
          style={{
            background: `linear-gradient(135deg, #0b2922 0%, #0f172a 100%)`,
            overflow: 'hidden',
          }}
        >
          {/* Left: Real Settings Users screenshot */}
          <div
            style={{
              position: 'absolute',
              left: 64,
              top: 155,
              width: 1020,
              borderRadius: 22,
              overflow: 'hidden',
              background: '#ffffff',
              border: '2px solid rgba(255,255,255,0.2)',
              boxShadow: '0 32px 72px rgba(0,0,0,0.45)',
              transform: `translateY(${(1 - calloutIn) * 28}px)`,
            }}
          >
            <Img
              src={staticFile(beat.src)}
              style={{ width: 1020, height: 574, objectFit: 'cover', display: 'block' }}
            />
          </div>

          {/* Right: Crisp Owner vs Staff Permission Matrix Card */}
          <div
            style={{
              position: 'absolute',
              right: 64,
              top: 155,
              width: 720,
              padding: '32px 34px',
              borderRadius: 24,
              background: 'rgba(255,255,255,0.97)',
              boxShadow: '0 32px 72px rgba(0,0,0,0.45)',
              transform: `translateX(${(1 - calloutIn) * 40}px)`,
              display: 'flex',
              flexDirection: 'column',
              gap: 18,
            }}
          >
            <div style={{ fontFamily: THEME.fontDisplay, fontSize: 30, fontWeight: 800, color: THEME.textMain }}>
              Bảo vệ dữ liệu Chủ sân tuyệt đối
            </div>
            <div style={{ fontFamily: THEME.fontBody, fontSize: 21, color: THEME.textMuted, lineHeight: 1.4 }}>
              Tài khoản <strong>Nhân viên</strong> chỉ thao tác tại quầy — mọi số liệu nhạy cảm đều tự động khóa kín:
            </div>
            {[
              { ok: true, label: 'Đặt sân, Nhận sân, Gọi nước & Thu tiền ca trực' },
              { ok: true, label: 'Tự động lưu tên người thu trên từng giao dịch' },
              { ok: false, label: 'Ẩn hoàn toàn Sổ Thu chi & Doanh thu lãi lỗ' },
              { ok: false, label: 'Ẩn Báo cáo, Cài đặt hệ thống & Giá vốn kho' },
              { ok: false, label: 'Không có quyền xóa lịch sử — chỉ Chủ sân xóa được' },
            ].map((row) => (
              <div
                key={row.label}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 14,
                  padding: '12px 16px',
                  borderRadius: 14,
                  background: row.ok ? '#ecfdf5' : '#fef2f2',
                  border: `1.5px solid ${row.ok ? '#a7f3d0' : '#fecaca'}`,
                  fontFamily: THEME.fontBody,
                  fontSize: 21,
                  fontWeight: 600,
                  color: row.ok ? '#065f46' : '#991b1b',
                }}
              >
                <span style={{ fontSize: 24, fontWeight: 800 }}>{row.ok ? '✓' : '✕'}</span>
                <span>{row.label}</span>
              </div>
            ))}
          </div>
        </AbsoluteFill>
      )}

      {beat.kind === 'mobile_split' && (
        <AbsoluteFill
          style={{
            background: `linear-gradient(135deg, #0d3b31 0%, #0f172a 100%)`,
            overflow: 'hidden',
          }}
        >
          {/* Left: Desktop screen subtly framed */}
          <div
            style={{
              position: 'absolute',
              left: 64,
              top: 168,
              width: 1140,
              borderRadius: 22,
              overflow: 'hidden',
              background: '#ffffff',
              border: '2px solid rgba(255,255,255,0.2)',
              boxShadow: '0 32px 72px rgba(0,0,0,0.45)',
              transform: `translateY(${(1 - calloutIn) * 32}px)`,
            }}
          >
            <div style={{ width: 1140, height: 641, position: 'relative' }}>
              <Img
                src={staticFile(beat.src)}
                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
              />
            </div>
          </div>

          {/* Right: Mobile Phone Mockup */}
          <div
            style={{
              position: 'absolute',
              right: 130,
              top: 162,
              transform: `translateY(${(1 - calloutIn) * 56}px) rotate(1.5deg)`,
            }}
          >
            <PhoneMockup src={beat.mobileSrc ?? 'captures/24_mobile_court_map.png'} width={325} />
          </div>

          {/* Sync Connector Pill */}
          <div
            style={{
              position: 'absolute',
              left: 940,
              top: 468,
              padding: '14px 24px',
              borderRadius: 999,
              background: `linear-gradient(135deg, ${THEME.brand}, ${THEME.brandBright})`,
              color: '#ffffff',
              fontFamily: THEME.fontDisplay,
              fontSize: 24,
              fontWeight: 800,
              boxShadow: '0 16px 40px rgba(16, 185, 129, 0.5)',
              border: '2px solid rgba(255,255,255,0.35)',
              transform: `scale(${0.8 + 0.2 * calloutIn})`,
              zIndex: 20,
            }}
          >
            ⇄ {beat.mobileLabel ?? 'Đồng bộ Data Version 12s'}
          </div>
        </AbsoluteFill>
      )}

      {/* Optional Top-Right Feature Callout Card */}
      {beat.callout && (
        <div
          style={{
            position: 'absolute',
            top: 26,
            right: 32,
            maxWidth: 480,
            padding: '14px 22px',
            borderRadius: 16,
            background: 'rgba(255, 255, 255, 0.96)',
            borderLeft: `6px solid ${beat.callout.accent ?? THEME.brandBright}`,
            boxShadow: '0 18px 42px rgba(15, 23, 42, 0.22)',
            opacity: calloutIn,
            transform: `translateX(${(1 - calloutIn) * 24}px)`,
            zIndex: 38,
          }}
        >
          <div
            style={{
              fontFamily: THEME.fontDisplay,
              fontSize: 22,
              fontWeight: 800,
              color: THEME.textMain,
              marginBottom: 4,
            }}
          >
            {beat.callout.title}
          </div>
          <div
            style={{
              fontFamily: THEME.fontBody,
              fontSize: 18,
              fontWeight: 500,
              color: THEME.textMuted,
              lineHeight: 1.35,
            }}
          >
            {beat.callout.detail}
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};

export const TutorialScene: React.FC<{
  beats: BeatSpec[];
  durationInFrames: number;
}> = ({ beats, durationInFrames }) => {
  const frame = useCurrentFrame();
  const fadeOut = interpolate(frame, [durationInFrames - 10, durationInFrames], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.quad),
  });

  return (
    <AbsoluteFill style={{ backgroundColor: THEME.bgCanvas, opacity: fadeOut }}>
      {beats.map((beat, idx) => {
        const from = Math.max(0, Math.round(beat.startPct * durationInFrames) - (idx > 0 ? 10 : 0));
        const end = Math.min(durationInFrames, Math.round(beat.endPct * durationInFrames));
        const dur = Math.max(15, end - from);
        return (
          <Sequence key={idx} from={from} durationInFrames={dur}>
            <BeatRenderer beat={beat} beatDuration={dur} isFirst={idx === 0} />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
