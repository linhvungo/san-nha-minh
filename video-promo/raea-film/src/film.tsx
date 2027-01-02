import { film, For, Part, Show, useFrame } from "raea";
import fRegular from "../fonts/BeVietnamPro-Regular.ttf";
import fMedium from "../fonts/BeVietnamPro-Medium.ttf";
import fSemiBold from "../fonts/BeVietnamPro-SemiBold.ttf";
import fBold from "../fonts/BeVietnamPro-Bold.ttf";
import fExtraBold from "../fonts/BeVietnamPro-ExtraBold.ttf";

import img02 from "../assets/captures/02_court_map.png";
import img03 from "../assets/captures/03_settings_info.png";
import img04 from "../assets/captures/04_settings_banks.png";
import img05 from "../assets/captures/05_settings_courts.png";
import img06 from "../assets/captures/06_settings_pricing.png";
import img07 from "../assets/captures/07_booking_modal.png";
import img07a from "../assets/captures/07a_booking_top.png";
import img07c from "../assets/captures/07c_booking_match_opt.png";
import img08 from "../assets/captures/08_booking_qr_zoom.png";
import img09 from "../assets/captures/09_session_pos.png";
import img10 from "../assets/captures/10_checkout_split.png";
import img11 from "../assets/captures/11_schedule_day.png";
import img12 from "../assets/captures/12_schedule_week.png";
import img13 from "../assets/captures/13_fixed_booking.png";
import img14 from "../assets/captures/14_matchmaking.png";
import img15 from "../assets/captures/15_pos_inventory.png";
import img16 from "../assets/captures/16_customers_list.png";
import img17 from "../assets/captures/17_customer_drawer.png";
import img18 from "../assets/captures/18_cashbook.png";
import img19 from "../assets/captures/19_reports_top.png";
import img20 from "../assets/captures/20_reports_heatmap.png";
import img21 from "../assets/captures/21_settings_users.png";
import img22 from "../assets/captures/22_staff_view.png";
import img23 from "../assets/captures/23_ctrl_k.png";
import img24 from "../assets/captures/24_mobile_court_map.png";
import img25 from "../assets/captures/25_mobile_booking.png";

import wav01 from "../assets/audio/scene_01_intro.wav";
import wav02 from "../assets/audio/scene_02_setup.wav";
import wav03 from "../assets/audio/scene_03_court_map.wav";
import wav04 from "../assets/audio/scene_04_booking.wav";
import wav05 from "../assets/audio/scene_05_checkin_pos.wav";
import wav06 from "../assets/audio/scene_06_schedule_fixed.wav";
import wav07 from "../assets/audio/scene_07_matchmaking.wav";
import wav08 from "../assets/audio/scene_08_inventory.wav";
import wav09 from "../assets/audio/scene_09_customers_debt.wav";
import wav10 from "../assets/audio/scene_10_cashbook.wav";
import wav11 from "../assets/audio/scene_11_reports.wav";
import wav12 from "../assets/audio/scene_12_roles_mobile_sync.wav";
import wav13 from "../assets/audio/scene_13_outro.wav";

import bgm from "../assets/audio/bgm.mp3";
import sfxWhoosh from "../assets/audio/whoosh.wav";
import sfxClick from "../assets/audio/click.wav";
import sfxChime from "../assets/audio/chime.wav";

import {
  BrowserChromeBar,
  BrowserShadowFrame,
  BrowserShot,
  CalloutCard,
  ChapterBumper,
  FPS,
  H,
  IntroHero,
  MobileSplitShowcase,
  OutroShowcase,
  RoleCompareShowcase,
  StadiumBackdrop3D,
  StepHeaderBadge,
  VoiceSubtitleBar,
  W,
} from "./components";
import { SCENES } from "./timings_data";
import { SCENE_BUMPER, SCENE_SHOTS } from "./shots";

const IMAGES: Record<string, string> = {
  "02_court_map": img02,
  "03_settings_info": img03,
  "04_settings_banks": img04,
  "05_settings_courts": img05,
  "06_settings_pricing": img06,
  "07_booking_modal": img07,
  "07a_booking_top": img07a,
  "07c_booking_match_opt": img07c,
  "08_booking_qr_zoom": img08,
  "09_session_pos": img09,
  "10_checkout_split": img10,
  "11_schedule_day": img11,
  "12_schedule_week": img12,
  "13_fixed_booking": img13,
  "14_matchmaking": img14,
  "15_pos_inventory": img15,
  "16_customers_list": img16,
  "17_customer_drawer": img17,
  "18_cashbook": img18,
  "19_reports_top": img19,
  "20_reports_heatmap": img20,
  "21_settings_users": img21,
  "22_staff_view": img22,
  "23_ctrl_k": img23,
  "24_mobile_court_map": img24,
  "25_mobile_booking": img25,
};

const AUDIO_MAP: Record<string, string> = {
  scene_01_intro: wav01,
  scene_02_setup: wav02,
  scene_03_court_map: wav03,
  scene_04_booking: wav04,
  scene_05_checkin_pos: wav05,
  scene_06_schedule_fixed: wav06,
  scene_07_matchmaking: wav07,
  scene_08_inventory: wav08,
  scene_09_customers_debt: wav09,
  scene_10_cashbook: wav10,
  scene_11_reports: wav11,
  scene_12_roles_mobile_sync: wav12,
  scene_13_outro: wav13,
};

const AUDIO_OFFSET_SEC = 0.2;
const AUDIO_OFFSET_F = Math.round(AUDIO_OFFSET_SEC * FPS);

// Build exact continuous timeline directly from audio_timings.json
let cursor = 0;
const TIMELINE = SCENES.map((sc, idx) => {
  const audioFrames = Math.ceil(sc.durationSec * FPS);
  const tailPad = idx === 0 ? 28 : idx === SCENES.length - 1 ? 52 : 20;
  const durationFrames = AUDIO_OFFSET_F + audioFrames + tailPad;
  const from = cursor;
  cursor += durationFrames;
  return { ...sc, from, audioFrames, durationFrames };
});
const TOTAL_FRAMES = cursor;

function GlobalFilm() {
  const rootFrame = useFrame();
  const globalPct = () => (rootFrame() + 1) / TOTAL_FRAMES;

  return (
    <>
      <StadiumBackdrop3D totalFrames={TOTAL_FRAMES} />
      {/* Background music — raea automatically ducks 6dB under voiceover */}
      <music src={bgm} loop volume={0.14} />

      <For each={TIMELINE}>
        {(sc, idx) => {
          const isIntro = sc.id === "scene_01_intro";
          const isOutro = sc.id === "scene_13_outro";
          const shots = SCENE_SHOTS[sc.id] ?? [];
          const bumper = SCENE_BUMPER[sc.id];

          return (
            <Part from={sc.from} frames={sc.durationFrames}>
              {/* Voiceover audio synced at +0.20s */}
              <Part from={AUDIO_OFFSET_F} frames={sc.audioFrames + 6}>
                <sound src={AUDIO_MAP[sc.id]} voice volume={1.0} />
              </Part>

              {/* Subtle soft transition whoosh SFX between chapters */}
              <Show when={idx() > 0}>
                <Part from={0} frames={14}>
                  <sound src={sfxWhoosh} volume={0.14} />
                </Part>
              </Show>

              {/* Visual Layer */}
              <Show when={isIntro}>
                <IntroHero desktopSrc={img02} mobileSrc={img24} durationFrames={sc.durationFrames} />
              </Show>

      <Show when={isOutro}>
        <OutroShowcase
          durationFrames={sc.durationFrames}
          cards={[
            { src: img02, label: "Sơ đồ sân trực quan" },
            { src: img07, label: "Đặt sân & 50 NH VietQR" },
            { src: img19, label: "Báo cáo & Heatmap" },
          ]}
        />
        <Part from={10} frames={18}>
          <sound src={sfxChime} volume={0.22} />
        </Part>
      </Show>

              <Show when={!isIntro && !isOutro}>
                {/* Persistent browser shadow & chrome bar ONLY for pure-screen chapters (or per screen run in mixed chapters like scene 12) */}
                <Show when={shots.every((s) => s.kind === "screen")}>
                  <BrowserShadowFrame durationFrames={sc.durationFrames} />
                  <BrowserChromeBar durationFrames={sc.durationFrames} />
                </Show>

                {/* Persistent top-left step badge rendered ONCE per chapter (rock-steady!) */}
                <StepHeaderBadge stepBadge={sc.stepBadge} title={sc.title} durationFrames={sc.durationFrames} />

                <For each={shots}>
                  {(shot, sIdx) => {
                    const sf = Math.round((shot.startSec + AUDIO_OFFSET_SEC) * FPS);
                    const se =
                      sIdx() === shots.length - 1
                        ? sc.durationFrames
                        : Math.round((shot.endSec + AUDIO_OFFSET_SEC) * FPS);
                    const startF = sIdx() === 0 ? 0 : sf;
                    const durF = Math.max(15, se - startF);
                    const allScreen = shots.every((s) => s.kind === "screen");
                    const prevShot = sIdx() > 0 ? shots[sIdx() - 1] : undefined;
                    const nextShot = sIdx() < shots.length - 1 ? shots[sIdx() + 1] : undefined;
                    const samePrevImg = !!(prevShot && prevShot.kind === "screen" && shot.kind === "screen" && prevShot.img === shot.img);
                    const sameNextImg = !!(nextShot && nextShot.kind === "screen" && shot.kind === "screen" && nextShot.img === shot.img);
                    const prevImgSrc = prevShot && prevShot.kind === "screen" ? IMAGES[prevShot.img] : undefined;
                    const isFirstShot = sIdx() === 0;
                    const isLastShot = sIdx() === shots.length - 1;
                    const samePrevCallout = !!(prevShot && prevShot.callout?.title === shot.callout?.title);
                    const sameNextCallout = !!(nextShot && nextShot.callout?.title === shot.callout?.title);

                    return (
                      <Part from={startF} frames={durF}>
                        <Show when={shot.kind === "screen"}>
                          <Show when={!allScreen}>
                            <BrowserShadowFrame durationFrames={durF} />
                            <BrowserChromeBar durationFrames={durF} />
                          </Show>
                          <BrowserShot
                            shot={shot}
                            imgSrc={IMAGES[shot.img]}
                            prevImgSrc={prevImgSrc}
                            samePrevImg={samePrevImg}
                            sameNextImg={sameNextImg}
                            isFirstShot={isFirstShot || (!allScreen && prevShot?.kind !== "screen")}
                            isLastShot={isLastShot || (!allScreen && nextShot?.kind !== "screen")}
                            durationFrames={durF}
                          />
                        </Show>
                        <Show when={shot.kind === "mobile_split"}>
                          <MobileSplitShowcase
                            desktopSrc={IMAGES[shot.img]}
                            mobileSrc={IMAGES[shot.mobileImg ?? "24_mobile_court_map"]}
                            durationFrames={durF}
                          />
                        </Show>
                        <Show when={shot.kind === "role_compare"}>
                          <RoleCompareShowcase imgSrc={IMAGES[shot.img]} durationFrames={durF} />
                        </Show>

                        {/* Click SFX locked to animated cursor clickAt */}
                        <Show when={shot.cursor?.clickAt !== undefined}>
                          <Part from={Math.round(shot.cursor!.clickAt! * FPS)} frames={6}>
                            <sound src={sfxClick} volume={0.32} />
                          </Part>
                        </Show>
                        {/* Gentle chime SFX on key moments */}
                        <Show when={shot.chime}>
                          <Part from={6} frames={18}>
                            <sound src={sfxChime} volume={0.16} />
                          </Part>
                        </Show>

                        {/* Smooth top-right contextual callout card (steady if text unchanged!) */}
                        <CalloutCard
                          callout={shot.callout}
                          durationFrames={durF}
                          fadeIn={!samePrevCallout}
                          fadeOut={!sameNextCallout}
                        />
                      </Part>
                    );
                  }}
                </For>

                {/* Calm Chapter Bumper at scene opening */}
                <Show when={bumper}>
                  <Part from={6} frames={Math.round(bumper!.duration * FPS)}>
                    <ChapterBumper
                      num={bumper!.num}
                      label={bumper!.label}
                      durationFrames={Math.round(bumper!.duration * FPS)}
                    />
                  </Part>
                </Show>
              </Show>

              {/* Exact Cue-Synced Vietnamese Subtitle Pill + Live Voice Equalizer */}
              <VoiceSubtitleBar
                cues={sc.cues}
                sceneOffsetSec={AUDIO_OFFSET_SEC}
                globalPct={globalPct}
              />
            </Part>
          );
        }}
      </For>
    </>
  );
}

export default film({
  width: W,
  height: H,
  fps: FPS,
  frames: TOTAL_FRAMES,
  lufs: -14,
  fonts: [fRegular, fMedium, fSemiBold, fBold, fExtraBold],
  view: () => <GlobalFilm />,
});
