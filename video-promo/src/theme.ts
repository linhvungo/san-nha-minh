export const THEME = {
  brand: '#0f766e',
  brandDark: '#0d4a3a',
  brandGreen: '#15803d',
  brandBright: '#10b981',
  brandSoft: '#ecfdf5',
  bgCanvas: '#f4f7f5',
  bgDark: '#0b1714',
  surface: '#ffffff',
  border: '#e2e8f0',
  textMain: '#0f172a',
  textMuted: '#475569',
  amber: '#f59e0b',
  red: '#dc2626',
  sky: '#0284c7',
  fontDisplay: '"Be Vietnam Pro", "Plus Jakarta Sans", system-ui, sans-serif',
  fontBody: '"Be Vietnam Pro", "DM Sans", system-ui, sans-serif',
  fontMono: '"JetBrains Mono", ui-monospace, monospace',
} as const;

export const FPS = 30;
export const WIDTH = 1920;
export const HEIGHT = 1080;

// Outro CTA config — để trống theo yêu cầu ("Outro CTA làm sau"), chỉ cần điền khi muốn bật
export const OUTRO_CTA = {
  enabled: false,
  headline: '',
  contactLine: '',
  url: '',
};
