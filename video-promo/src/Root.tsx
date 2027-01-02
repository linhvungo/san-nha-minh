import React from 'react';
import { Composition } from 'remotion';
import manifestData from '../public/audio/audio_manifest.json';
import { computeTimeline, ManifestScene, PromoProps, SanNhaMinhPromo } from './SanNhaMinhPromo';
import { FPS, HEIGHT, WIDTH } from './theme';

const scenes = (manifestData.scenes ?? []) as ManifestScene[];
const { totalFrames } = computeTimeline(scenes);

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition<PromoProps>
        id="SanNhaMinhPromo"
        component={SanNhaMinhPromo}
        durationInFrames={totalFrames}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
        defaultProps={{
          scenes,
          showSubtitles: true,
          bgmEnabled: true,
          bgmVolume: 0.085,
        }}
      />
    </>
  );
};
