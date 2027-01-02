import React from 'react';
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame } from 'remotion';
import { FontLoader } from './components/FontLoader';
import { IntroScene } from './components/IntroScene';
import { OutroScene } from './components/OutroScene';
import { StepChrome } from './components/StepChrome';
import { TutorialScene } from './components/TutorialScene';
import { SCENE_BEATS } from './data/storyboard';
import { FPS, THEME } from './theme';

export type ManifestScene = {
  id: string;
  step_badge: string;
  title: string;
  subtitle_headline: string;
  voice_text: string;
  audio_file: string;
  duration_sec: number;
};

export type PromoProps = {
  scenes: ManifestScene[];
  showSubtitles: boolean;
  bgmEnabled: boolean;
  bgmVolume: number;
};

export const SCENE_PAD_FRAMES = 22; // ~0.73s breathing room between chapters (aesthetic-rules R1)

export function computeTimeline(scenes: ManifestScene[]) {
  let cursor = 0;
  const entries = scenes.map((sc, idx) => {
    const audioFrames = Math.ceil(sc.duration_sec * FPS);
    const pad = idx === 0 ? 30 : idx === scenes.length - 1 ? 45 : SCENE_PAD_FRAMES;
    const durationInFrames = audioFrames + pad;
    const from = cursor;
    cursor += durationInFrames;
    return {
      ...sc,
      from,
      audioFrames,
      durationInFrames,
    };
  });
  return { entries, totalFrames: Math.max(30, cursor) };
}

export const SanNhaMinhPromo: React.FC<PromoProps> = ({
  scenes,
  showSubtitles = true,
  bgmEnabled = true,
  bgmVolume = 0.085,
}) => {
  const frame = useCurrentFrame();
  const { entries, totalFrames } = React.useMemo(() => computeTimeline(scenes), [scenes]);

  // Smooth BGM fade in/out + subtle volume ducking during voiceover
  const bgmVolAt = (f: number) => {
    const fadeIn = interpolate(f, [0, 45], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
    const fadeOut = interpolate(f, [totalFrames - 60, totalFrames], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
    // Slight boost during Intro/Outro breathing tail
    const introBoost = f < 30 ? 1.5 : 1;
    const outroBoost = f > totalFrames - 50 ? 1.6 : 1;
    return bgmVolume * fadeIn * fadeOut * Math.max(introBoost, outroBoost);
  };

  return (
    <FontLoader>
      <AbsoluteFill style={{ backgroundColor: THEME.bgDark }}>
        {/* Background Music Layer (Looped cleanly, ducked under voiceover) */}
        {bgmEnabled && (
          <Audio src={staticFile('audio/bgm/bgm.mp3')} loop volume={bgmVolAt} />
        )}

        {/* 13 Sequenced Audio-Driven Scenes */}
        {entries.map((sc, idx) => {
          const globalProgress = (frame + 1) / totalFrames;
          const isIntro = sc.id === 'scene_01_intro';
          const isOutro = sc.id === 'scene_13_outro';
          const beats = SCENE_BEATS[sc.id] ?? [];

          return (
            <Sequence key={sc.id} from={sc.from} durationInFrames={sc.durationInFrames}>
              {/* Visual Layer */}
              {isIntro ? (
                <IntroScene durationInFrames={sc.durationInFrames} />
              ) : isOutro ? (
                <OutroScene durationInFrames={sc.durationInFrames} />
              ) : (
                <TutorialScene beats={beats} durationInFrames={sc.durationInFrames} />
              )}

              {/* Voiceover Audio (gemini-4-live Southern/Can Tho male vi-vn-training-6) */}
              <Sequence from={6} durationInFrames={sc.audioFrames + 6}>
                <Audio src={staticFile(sc.audio_file)} volume={1} />
              </Sequence>

              {/* Subtle Transition Whoosh SFX at scene boundaries (not on frame 0) */}
              {idx > 0 && (
                <Sequence from={0} durationInFrames={14}>
                  <Audio src={staticFile('audio/sfx/whoosh.wav')} volume={0.32} />
                </Sequence>
              )}

              {/* Subtle Chime SFX when VietQR / Checkout / Outro lands */}
              {(sc.id === 'scene_04_booking' || sc.id === 'scene_05_checkin_pos' || isOutro) && (
                <Sequence from={Math.round(sc.durationInFrames * (isOutro ? 0.08 : 0.68))} durationInFrames={16}>
                  <Audio src={staticFile('audio/sfx/chime.wav')} volume={0.3} />
                </Sequence>
              )}

              {/* Step Badge, Vietnamese Subtitles & Global Progress Bar */}
              <StepChrome
                stepBadge={sc.step_badge}
                title={sc.title}
                voiceText={sc.voice_text}
                durationInFrames={sc.durationInFrames}
                audioDurationFrames={sc.audioFrames}
                globalProgress={globalProgress}
                showSubtitles={showSubtitles}
                hideBadge={isIntro || isOutro}
              />
            </Sequence>
          );
        })}
      </AbsoluteFill>
    </FontLoader>
  );
};
