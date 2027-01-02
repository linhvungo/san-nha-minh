import React from 'react';
import { Img, staticFile } from 'remotion';

export const PhoneMockup: React.FC<{
  src: string;
  width?: number;
  style?: React.CSSProperties;
}> = ({ src, width = 340, style }) => {
  const height = Math.round(width * (844 / 390));
  return (
    <div
      style={{
        width: width + 24,
        height: height + 24,
        borderRadius: 52,
        padding: 12,
        background: 'linear-gradient(145deg, #1e293b, #0f172a)',
        boxShadow: '0 36px 80px rgba(15, 23, 42, 0.42), inset 0 0 0 2px rgba(255,255,255,0.14)',
        position: 'relative',
        ...style,
      }}
    >
      {/* Dynamic Island notch */}
      <div
        style={{
          position: 'absolute',
          top: 20,
          left: '50%',
          transform: 'translateX(-50%)',
          width: Math.round(width * 0.28),
          height: 22,
          borderRadius: 999,
          background: '#020617',
          zIndex: 10,
        }}
      />
      <div
        style={{
          width,
          height,
          borderRadius: 40,
          overflow: 'hidden',
          background: '#ffffff',
          position: 'relative',
        }}
      >
        <Img
          src={staticFile(src)}
          style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
        />
      </div>
    </div>
  );
};
