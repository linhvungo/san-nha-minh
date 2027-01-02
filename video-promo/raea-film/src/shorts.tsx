import { For, mix, ramp, Show, spring, useFrame } from "raea";
import type { Cue } from "./timings_data";

export const SHORT_W = 1080;
export const SHORT_H = 1920;
export const SHORT_FPS = 30;

/** Deep vertical emerald stadium backdrop for 9:16 Shorts / TikTok / Reels */
export function ShortBackdrop() {
  const f = useFrame();
  const t = () => f() / SHORT_FPS;
  const rings = [0, 1, 2, 3, 4];
  return (
    <>
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(960px 960px at 50% 28%, #115e59 0%, #09352b 48%, #041612 100%)",
        }}
      />
      <perspectiveCamera position={[0, 0, 10]} lookAt={[0, 0, 0]} args={[44]} />
      <For each={rings}>
        {(i) => (
          <mesh
            position={[
              Math.sin(t() * 0.22 + i * 1.3) * 2.2,
              Math.cos(t() * 0.16 + i * 0.8) * 3.8,
              -5 - (i % 3) * 1.4,
            ]}
            rotation={[0.5 + t() * 0.08 + i * 0.4, 0.3 + i * 0.5, i * 0.3]}
            scale={1.4 + i * 0.45}
          >
            <torusGeometry args={[1, 0.015, 10, 64]} />
            <meshBasicMaterial color="#34d399" transparent opacity={0.14} />
          </mesh>
        )}
      </For>
    </>
  );
}

/** Persistent Top Safe-Zone Brand Header */
export function ShortHeader() {
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        top: 112,
        display: "flex",
        "justify-content": "center",
      }}
    >
      <div
        style={{
          display: "flex",
          "align-items": "center",
          gap: 14,
          padding: "12px 26px 12px 14px",
          borderRadius: 999,
          background: "rgba(4, 22, 18, 0.88)",
          border: "2px solid rgba(52, 211, 153, 0.55)",
          boxShadow: "0 16px 40px rgba(0,0,0,0.45)",
        }}
      >
        <div
          style={{
            width: 44,
            height: 44,
            borderRadius: 12,
            background: "linear-gradient(135deg, #0f766e, #10b981)",
            display: "flex",
            "align-items": "center",
            "justify-content": "center",
            color: "#ffffff",
            fontFamily: "Be Vietnam Pro",
            fontSize: 24,
            fontWeight: 800,
          }}
        >
          M
        </div>
        <span style={{ fontFamily: "Be Vietnam Pro", fontSize: 28, fontWeight: 800, color: "#ffffff" }}>
          Sân Trên Mây · <span style={{ color: "#34d399" }}>CloudCourt</span>
        </span>
      </div>
    </div>
  );
}

/** Vertical Hook Visual tailored for each of the 4 Hook IDs */
export function ShortHookCard(p: { hookId: string; mobileSrc: string; durationFrames: number }) {
  const f = useFrame();
  const t = () => f() / SHORT_FPS;
  const s = () => spring(t(), { stiffness: 170, damping: 18 });
  const exit = () => 1 - ramp(f(), p.durationFrames - 10, p.durationFrames);

  const configs: Record<string, { kicker: string; headline: string; accent: string; bullets: string[] }> = {
    hook_01: {
      kicker: "SO SÁNH CHI PHÍ THỰC TẾ",
      headline: "Đừng Tốn Tiền Triệu\nThuê Phần Mềm Sân!",
      accent: "#34d399",
      bullets: ["Khởi tạo & Server: 0 đ", "Mở rộng sân & NV: 0 đ", "Duy trì hàng tháng: 0 đ"],
    },
    hook_02: {
      kicker: "NỖI ĐAU CHỦ SÂN",
      headline: "Vốn Mặt Bằng Đã Nặng\nĐừng Gồng Phí Tháng!",
      accent: "#34d399",
      bullets: ["Không phí cài server", "Không phí thuê bao tháng", "Không giới hạn sân & NV"],
    },
    hook_03: {
      kicker: "AN TOÀN DỮ LIỆU 100%",
      headline: "Ngưng Đóng Phí Là\nKhóa App, Mất Khách?",
      accent: "#fbbf24",
      bullets: ["Chạy Google Sheets của bạn", "Server 0 đ · Duy trì 0 đ", "Toàn quyền Google Drive"],
    },
    hook_04: {
      kicker: "TỐN TIỀN TRIỆU? QUÊN ĐI!",
      headline: "Quản Lý Sân\nTrọn Đời Với 0 đ!",
      accent: "#34d399",
      bullets: ["0 đ Server ban đầu", "0 đ Phí tháng duy trì", "Không giới hạn sân & NV"],
    },
  };
  const cfg = configs[p.hookId] ?? configs.hook_01;

  return (
    <>
      <div
        style={{
          position: "absolute",
          left: 60,
          right: 60,
          top: 238,
          display: "flex",
          "flex-direction": "column",
          "align-items": "center",
          gap: 20,
          opacity: Math.min(1, s()) * exit(),
          translate: `0px ${mix(30, 0, s())}px`,
        }}
      >
        <div
          style={{
            padding: "10px 24px",
            borderRadius: 999,
            background: "rgba(255,255,255,0.1)",
            border: "1.5px solid rgba(52,211,153,0.45)",
            fontFamily: "Be Vietnam Pro",
            fontSize: 24,
            fontWeight: 800,
            color: cfg.accent,
            letterSpacing: "0.06em",
          }}
        >
          {cfg.kicker}
        </div>
        <div
          style={{
            fontFamily: "Be Vietnam Pro",
            fontSize: 68,
            lineHeight: 1.15,
            fontWeight: 800,
            color: "#ffffff",
            textAlign: "center",
          }}
        >
          {cfg.headline}
        </div>
      </div>

      {/* 3 Big Punch Pills */}
      <For each={cfg.bullets}>
        {(txt, i) => {
          const bs = () => spring(Math.max(0, t() - 0.35 - i() * 0.22), { stiffness: 180, damping: 17 });
          return (
            <div
              style={{
                position: "absolute",
                left: 88,
                right: 88,
                top: 560 + i() * 108,
                padding: "20px 30px",
                borderRadius: 20,
                background: "rgba(6, 35, 29, 0.94)",
                border: "2px solid #34d399",
                boxShadow: "0 20px 44px rgba(0,0,0,0.45)",
                fontFamily: "Be Vietnam Pro",
                fontSize: 36,
                fontWeight: 800,
                color: "#ecfdf5",
                textAlign: "center",
                opacity: Math.min(1, bs()) * exit(),
                translate: `${mix(-36, 0, bs())}px 0px`,
              }}
            >
              {txt}
            </div>
          );
        }}
      </For>

      {/* Phone Mockup Preview */}
      <div
        style={{
          position: "absolute",
          left: (SHORT_W - 410) / 2,
          top: 930,
          width: 410,
          height: 620,
          borderRadius: 48,
          padding: 12,
          background: "linear-gradient(145deg, #334155, #0f172a)",
          boxShadow: "0 42px 96px rgba(0,0,0,0.65), 0 0 0 2px rgba(52,211,153,0.4)",
          opacity: Math.min(1, spring(Math.max(0, t() - 0.4), { stiffness: 140, damping: 18 })) * exit(),
          translate: `0px ${mix(50, 0, s())}px`,
        }}
      >
        <div style={{ width: 386, height: 596, borderRadius: 38, overflow: "hidden", background: "#fff" }}>
          <img src={p.mobileSrc} style={{ width: 386, height: 834, display: "block", "object-fit": "cover" }} />
        </div>
      </div>
    </>
  );
}

/** Vertical Feature Highlight Slide (Sơ đồ sân / Đặt sân VietQR / Báo cáo / CTA) */
export function ShortFeatureSlide(p: {
  tag: string;
  headline: string;
  imgSrc: string;
  durationFrames: number;
  isCta?: boolean;
}) {
  const f = useFrame();
  const t = () => f() / SHORT_FPS;
  const s = () => spring(t(), { stiffness: 170, damping: 18 });
  const exit = () => 1 - ramp(f(), p.durationFrames - 10, p.durationFrames);

  return (
    <>
      <div
        style={{
          position: "absolute",
          left: 60,
          right: 60,
          top: 256,
          display: "flex",
          "flex-direction": "column",
          "align-items": "center",
          gap: 18,
          opacity: Math.min(1, s()) * exit(),
          translate: `0px ${mix(26, 0, s())}px`,
        }}
      >
        <div
          style={{
            padding: "10px 26px",
            borderRadius: 999,
            background: "linear-gradient(135deg, #0f766e, #10b981)",
            fontFamily: "Be Vietnam Pro",
            fontSize: 26,
            fontWeight: 800,
            color: "#ffffff",
          }}
        >
          {p.tag}
        </div>
        <div
          style={{
            fontFamily: "Be Vietnam Pro",
            fontSize: 56,
            lineHeight: 1.2,
            fontWeight: 800,
            color: "#ffffff",
            textAlign: "center",
          }}
        >
          {p.headline}
        </div>
      </div>

      {/* Crisp Framed Screenshot */}
      <div
        style={{
          position: "absolute",
          left: 52,
          top: 560,
          width: 976,
          height: 582,
          borderRadius: 26,
          overflow: "hidden",
          background: "#fff",
          boxShadow: "0 44px 100px rgba(0,0,0,0.6), 0 0 0 3px rgba(52,211,153,0.45)",
          opacity: Math.min(1, s()) * exit(),
          scale: `${mix(0.92, 1, s())}`,
        }}
      >
        <div
          style={{
            height: 34,
            background: "#f1f5f9",
            borderBottom: "1px solid #cbd5e1",
            display: "flex",
            "align-items": "center",
            padding: "0 14px",
            gap: 8,
          }}
        >
          <div style={{ width: 10, height: 10, borderRadius: 99, background: "#f87171" }} />
          <div style={{ width: 10, height: 10, borderRadius: 99, background: "#fbbf24" }} />
          <div style={{ width: 10, height: 10, borderRadius: 99, background: "#34d399" }} />
        </div>
        <img src={p.imgSrc} style={{ width: 976, height: 548, display: "block" }} />
      </div>

      <Show when={p.isCta}>
        <div
          style={{
            position: "absolute",
            left: 110,
            right: 110,
            top: 1210,
            padding: "28px 34px",
            borderRadius: 26,
            background: "linear-gradient(135deg, #0f766e, #10b981)",
            border: "2px solid #a7f3d0",
            boxShadow: "0 28px 70px rgba(16,185,129,0.5)",
            textAlign: "center",
            fontFamily: "Be Vietnam Pro",
            fontSize: 40,
            fontWeight: 800,
            color: "#ffffff",
            opacity: Math.min(1, s()) * exit(),
          }}
        >
          Nhắn Ngay Để Trải Nghiệm!
        </div>
      </Show>
    </>
  );
}

/** Mobile Safe-Zone Subtitle Pill */
export function ShortSubtitles(p: { cues: Cue[]; offsetSec: number }) {
  const f = useFrame();
  const cur = () => f() / SHORT_FPS - p.offsetSec;
  const active = () => p.cues.find((c) => cur() >= c.start - 0.08 && cur() <= c.end + 0.14);

  return (
    <Show when={active()}>
      <div
        style={{
          position: "absolute",
          left: 56,
          right: 56,
          bottom: 248,
          display: "flex",
          "justify-content": "center",
        }}
      >
        <div
          style={{
            padding: "20px 30px",
            borderRadius: 24,
            background: "rgba(4, 22, 18, 0.94)",
            border: "2px solid rgba(52, 211, 153, 0.55)",
            boxShadow: "0 18px 44px rgba(0,0,0,0.5)",
            fontFamily: "Be Vietnam Pro",
            fontSize: 42,
            lineHeight: 1.32,
            fontWeight: 700,
            color: "#ffffff",
            textAlign: "center",
          }}
        >
          {active()!.text}
        </div>
      </div>
    </Show>
  );
}
