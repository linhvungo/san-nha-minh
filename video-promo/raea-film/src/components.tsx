import { easeInOut, easeOut, For, mix, ramp, Show, spring, useFrame } from "raea";
import type { Cue } from "./timings_data";
import type { Shot } from "./shots";

export const FPS = 30;
export const W = 1920;
export const H = 1080;

export const THEME = {
  brand: "#0f766e",
  brandDark: "#06231d",
  brandMid: "#0d4a3a",
  brandBright: "#10b981",
  mint: "#34d399",
  mintSoft: "#a7f3d0",
  amber: "#f59e0b",
  red: "#ef4444",
  sky: "#0ea5e9",
  ink: "#0f172a",
  muted: "#475569",
  font: "Be Vietnam Pro",
};

/** 3D Three.js WebGPU Ambient Stadium Backdrop — floating glowing mint rings + drifting depth particles */
export function StadiumBackdrop3D(p: { totalFrames: number }) {
  const f = useFrame();
  const t = () => f() / FPS;
  const rings = Array.from({ length: 7 }, (_, i) => i);
  const orbs = Array.from({ length: 18 }, (_, i) => ({
    x: ((i * 37) % 100) / 100 * 14 - 7,
    y: ((i * 53) % 100) / 100 * 8 - 4,
    z: -4 - (i % 5) * 1.4,
    r: 0.08 + (i % 3) * 0.06,
    speed: 0.35 + (i % 4) * 0.14,
  }));

  return (
    <>
      {/* Deep radial stadium background */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(1280px 760px at 78% 24%, #115e59 0%, #09352b 45%, #041612 100%)",
        }}
      />
      {/* Subtle animated SVG court blueprint lines drifting slowly */}
      <svg
        viewBox="0 0 1920 1080"
        style={{
          position: "absolute",
          inset: 0,
          opacity: 0.07,
          translate: `${Math.sin(t() * 0.25) * 18}px ${Math.cos(t() * 0.18) * 12}px`,
        }}
      >
        <rect x={140} y={80} width={1640} height={920} fill="none" stroke="#34d399" stroke-width={3} />
        <line x1={960} y1={80} x2={960} y2={1000} stroke="#34d399" stroke-width={3} stroke-dasharray="18 14" />
        <line x1={140} y1={220} x2={1780} y2={220} stroke="#34d399" stroke-width={2} />
        <line x1={140} y1={860} x2={1780} y2={860} stroke="#34d399" stroke-width={2} />
        <line x1={550} y1={80} x2={550} y2={1000} stroke="#34d399" stroke-width={2} />
        <line x1={1370} y1={80} x2={1370} y2={1000} stroke="#34d399" stroke-width={2} />
      </svg>

      {/* Subtle 3D floating rings & mint bokeh lights */}
      <perspectiveCamera position={[0, 0, 10]} lookAt={[0, 0, 0]} args={[42]} />
      <For each={rings}>
        {(i) => (
          <mesh
            position={[
              Math.sin(t() * 0.18 + i * 1.1) * 4.8,
              Math.cos(t() * 0.14 + i * 0.9) * 2.5,
              -5 - (i % 3) * 1.8,
            ]}
            rotation={[0.4 + t() * 0.08 + i * 0.3, 0.2 + t() * 0.06 + i * 0.5, i * 0.4]}
            scale={1.3 + (i % 3) * 0.65}
          >
            <torusGeometry args={[1, 0.012, 12, 72]} />
            <meshBasicMaterial color={i % 2 === 0 ? "#10b981" : "#34d399"} transparent opacity={0.14} />
          </mesh>
        )}
      </For>
      <For each={orbs}>
        {(o) => (
          <mesh
            position={[
              o.x + Math.sin(t() * o.speed + o.y) * 0.45,
              o.y + Math.cos(t() * o.speed + o.x) * 0.35,
              o.z,
            ]}
          >
            <circleGeometry args={[o.r, 24]} />
            <meshBasicMaterial color="#6ee7b7" transparent opacity={0.16} />
          </mesh>
        )}
      </For>
    </>
  );
}

/** Smooth, calm, eye-friendly browser frame for a single shot.
 *  - Persistent browser chrome bar is rendered once per scene (never flashes out between shots!).
 *  - When `samePrevImg` is true, the screenshot stays rock-solid at opacity 1 (ZERO dark flash!).
 *  - When `prevImgSrc` differs, the previous screenshot sits solid underneath while the new one
 *    softly cross-dissolves in over 18 frames (0.60s easeInOut) — ZERO dip to dark background!
 *  - Calm steady spotlight glow (NO rapid strobing!) with gentle 0.5s fade in/out. */
export function BrowserShot(p: {
  shot: Shot;
  imgSrc: string;
  prevImgSrc?: string;
  samePrevImg?: boolean;
  sameNextImg?: boolean;
  isFirstShot?: boolean;
  isLastShot?: boolean;
  durationFrames: number;
}) {
  const f = useFrame();
  const dur = () => Math.max(1, p.durationFrames);
  const t = () => f() / FPS;

  const CROSS_F = 18; // 0.60s silky cross-dissolve
  const SP_IN_F = 15; // 0.50s calm spotlight fade-in
  const SP_OUT_F = 14; // 0.47s calm spotlight fade-out

  // Screenshot opacity: NEVER drops to dark between consecutive shots!
  const imgOpacity = () => {
    const inOp = p.samePrevImg ? 1 : easeInOut(ramp(f(), 0, p.isFirstShot ? 16 : CROSS_F));
    const outOp = p.sameNextImg ? 1 : p.isLastShot ? 1 - easeInOut(ramp(f(), dur() - 16, dur())) : 1;
    return inOp * outOp;
  };

  // Spotlight gentle fade-in/out (zero harsh spring slam!)
  const spIn = () => easeInOut(ramp(f(), 6, 6 + SP_IN_F));
  const spOut = () => 1 - easeInOut(ramp(f(), dur() - SP_OUT_F, dur()));
  const spOp = () => spIn() * spOut();
  // Ultra-calm subtle breath instead of harsh 6.5 rad/s flashing strobe
  const spBreath = () => 0.44 + 0.08 * Math.sin(t() * 1.4);

  // Cursor glide & calm click ripple
  const cur = p.shot.cursor;
  const curDur = Math.min(1.6, Math.max(0.8, (p.shot.endSec - p.shot.startSec) * 0.48));
  const curProgress = () => easeInOut(ramp(t(), 0.35, 0.35 + curDur));
  const curX = () => (cur ? mix(cur.x0, cur.x1, curProgress()) : 0);
  const curY = () => (cur ? mix(cur.y0, cur.y1, curProgress()) : 0);
  const rippleT = () => (cur?.clickAt !== undefined ? ramp(t(), cur.clickAt, cur.clickAt + 0.7) : -1);

  const sp = p.shot.spotlight;
  const spColor = sp?.color ?? THEME.brandBright;
  const pad = 6;
  const winW = 1520;
  const barH = 38;
  const contentH = 855;
  const scaleToImg = contentH / 864;
  const winX = (W - winW) / 2;
  const winY = 86;
  const cY = winY + barH;

  // Keep screenshot base fade in/out cleanly ONLY at scene edges
  const sceneFadeIn = () => (p.isFirstShot ? easeInOut(ramp(f(), 0, 16)) : 1);
  const sceneFadeOut = () => (p.isLastShot ? 1 - easeInOut(ramp(f(), dur() - 16, dur())) : 1);

  return (
    <>
      {/* Surface 0: Previous screenshot held solid underneath during cross-dissolve (ZERO flash to dark!) */}
      <Show when={!p.samePrevImg && p.prevImgSrc && !p.isFirstShot}>
        <div
          style={{
            position: "absolute",
            left: winX,
            top: cY,
            width: winW,
            height: contentH,
            overflow: "hidden",
            "border-radius": "0px 0px 22px 22px",
            background: "#f4f7f5",
            opacity: sceneFadeOut(),
          }}
        >
          <img
            src={p.prevImgSrc!}
            style={{ position: "absolute", left: 0, top: 0, width: winW, height: contentH, display: "block" }}
          />
        </div>
      </Show>

      {/* Surface 1: Current screenshot (rock-solid opacity 1 if same image; silky cross-dissolve if changed!) */}
      <div
        style={{
          position: "absolute",
          left: winX,
          top: cY,
          width: winW,
          height: contentH,
          overflow: "hidden",
          "border-radius": "0px 0px 22px 22px",
          background: "#f4f7f5",
          opacity: imgOpacity(),
        }}
      >
        <img
          src={p.imgSrc}
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            width: winW,
            height: contentH,
            display: "block",
          }}
        />
      </div>

      {/* Surface 2: SVG Cutout Dimming Mask Spotlight (calm 0.25 alpha, gentle 0.5s fade, ZERO strobing!) */}
      <Show when={sp}>
        <svg
          viewBox="0 0 1536 864"
          style={{
            position: "absolute",
            left: winX,
            top: cY,
            width: winW,
            height: contentH,
            opacity: spOp() * sceneFadeIn() * sceneFadeOut(),
          }}
        >
          <defs>
            <mask id="spot-mask">
              <rect width={1536} height={864} fill="white" />
              <rect
                x={sp!.x - pad}
                y={sp!.y - pad}
                width={sp!.w + pad * 2}
                height={sp!.h + pad * 2}
                rx={sp!.r ?? 14}
                fill="black"
              />
            </mask>
          </defs>
          <rect width={1536} height={864} fill="rgba(4, 22, 18, 0.25)" mask="url(#spot-mask)" />
          <rect
            x={sp!.x - pad}
            y={sp!.y - pad}
            width={sp!.w + pad * 2}
            height={sp!.h + pad * 2}
            rx={sp!.r ?? 14}
            fill="none"
            stroke={spColor}
            stroke-width={3.5}
          />
        </svg>

        {/* Surface 3: Subtle calm ambient halo (steady, NO jarring blink!) */}
        <div
          style={{
            position: "absolute",
            left: winX + (sp!.x - pad - 4) * scaleToImg,
            top: cY + (sp!.y - pad - 4) * scaleToImg,
            width: (sp!.w + pad * 2 + 8) * scaleToImg,
            height: (sp!.h + pad * 2 + 8) * scaleToImg,
            borderRadius: (sp!.r ?? 14) + 3,
            border: `3.5px solid ${spColor}`,
            opacity: spBreath() * spOp() * sceneFadeIn() * sceneFadeOut(),
          }}
        />

        {/* Surface 4: Floating Spotlight Label Pill */}
        <Show when={sp!.label}>
          <div
            style={{
              position: "absolute",
              left: winX + Math.min(Math.max(16, sp!.x - pad), 1040) * scaleToImg,
              top: cY + (sp!.y > 58 ? sp!.y - pad - 48 : sp!.y + sp!.h + pad + 12) * scaleToImg,
              padding: "7px 16px",
              borderRadius: 10,
              background: spColor,
              color: "#ffffff",
              fontFamily: THEME.font,
              fontSize: 19,
              fontWeight: 700,
              whiteSpace: "nowrap",
              boxShadow: "0 10px 24px rgba(0, 0, 0, 0.28)",
              opacity: spOp() * sceneFadeIn() * sceneFadeOut(),
            }}
          >
            {sp!.label}
          </div>
        </Show>
      </Show>

      {/* Surface 5: Animated Vector Cursor */}
      <Show when={cur}>
        <div
          style={{
            position: "absolute",
            left: winX,
            top: cY,
            width: 34,
            height: 34,
            opacity: easeInOut(ramp(f(), 4, 16)) * (1 - easeInOut(ramp(f(), dur() - 16, dur() - 2))),
            translate: `${curX() * scaleToImg}px ${curY() * scaleToImg}px`,
            scale: `${rippleT() > 0 && rippleT() < 0.22 ? 0.88 : 1}`,
          }}
        >
          <svg viewBox="0 0 32 32" style={{ width: 34, height: 34 }}>
            <path
              d="M4 3L25 16L15.5 18.5L11.5 28L4 3Z"
              fill="#0f172a"
              stroke="#ffffff"
              stroke-width={2.5}
              stroke-linejoin="round"
            />
          </svg>
        </div>

        {/* Surface 6: Gentle Click Ripple Ring */}
        <Show when={rippleT() > 0 && rippleT() < 1}>
          <div
            style={{
              position: "absolute",
              left: winX + cur!.x1 * scaleToImg - 34,
              top: cY + cur!.y1 * scaleToImg - 34,
              width: 68,
              height: 68,
              opacity: (1 - rippleT()) * 0.75,
              scale: `${mix(0.4, 1.3, easeOut(rippleT()))}`,
            }}
          >
            <svg viewBox="0 0 80 80" style={{ width: 68, height: 68 }}>
              <circle cx={40} cy={40} r={30} fill="none" stroke={THEME.mint} stroke-width={4} />
            </svg>
          </div>
        </Show>
      </Show>
    </>
  );
}

/** Persistent Browser Frame Chrome Bar (mounted ONCE per chapter — NEVER flickers!) */
export function BrowserChromeBar(p: { durationFrames: number }) {
  const f = useFrame();
  const winW = 1520;
  const barH = 38;
  const winX = (W - winW) / 2;
  const winY = 86;
  const op = () => easeInOut(ramp(f(), 0, 16)) * (1 - easeInOut(ramp(f(), p.durationFrames - 16, p.durationFrames)));

  return (
    <div
      style={{
        position: "absolute",
        left: winX,
        top: winY,
        width: winW,
        height: barH,
        background: "#f1f5f9",
        borderBottom: "1px solid #cbd5e1",
        "border-radius": "22px 22px 0px 0px",
        display: "flex",
        "align-items": "center",
        padding: "0 18px",
        gap: 9,
        opacity: op(),
      }}
    >
      <div style={{ width: 12, height: 12, borderRadius: 99, background: "#f87171" }} />
      <div style={{ width: 12, height: 12, borderRadius: 99, background: "#fbbf24" }} />
      <div style={{ width: 12, height: 12, borderRadius: 99, background: "#34d399" }} />
      <div
        style={{
          marginLeft: 18,
          padding: "4px 16px",
          borderRadius: 99,
          background: "#ffffff",
          border: "1px solid #e2e8f0",
          fontFamily: THEME.font,
          fontSize: 13,
          fontWeight: 600,
          color: "#475569",
        }}
      >
        Sân Trên Mây - CloudCourt · Quản Lý Sân Cầu Lông &amp; Pickleball
      </div>
    </div>
  );
}

/** Persistent rounded shadow backdrop behind the screenshot (holds rock-steady across entire chapter!) */
export function BrowserShadowFrame(p: { durationFrames: number }) {
  const f = useFrame();
  const winW = 1520;
  const contentH = 855;
  const winX = (W - winW) / 2;
  const cY = 86 + 38;
  const op = () => easeInOut(ramp(f(), 0, 16)) * (1 - easeInOut(ramp(f(), p.durationFrames - 16, p.durationFrames)));
  return (
    <div
      style={{
        position: "absolute",
        left: winX,
        top: cY,
        width: winW,
        height: contentH,
        "border-radius": "0px 0px 22px 22px",
        background: "#f4f7f5",
        boxShadow: "0 40px 100px rgba(0, 0, 0, 0.52), 0 0 0 2px rgba(52, 211, 153, 0.25)",
        opacity: op(),
      }}
    />
  );
}

/** Side-by-side Desktop + Sleek Phone Frame showcase with calm smooth fade & steady sync connector */
export function MobileSplitShowcase(p: {
  desktopSrc: string;
  mobileSrc: string;
  durationFrames: number;
}) {
  const f = useFrame();
  const inOp = () => easeInOut(ramp(f(), 0, 18));
  const outOp = () => 1 - easeInOut(ramp(f(), p.durationFrames - 18, p.durationFrames));
  const op = () => inOp() * outOp();

  return (
    <div style={{ position: "absolute", inset: 0, opacity: op() }}>
      {/* Desktop card */}
      <div
        style={{
          position: "absolute",
          left: 88,
          top: 152,
          width: 1120,
          height: 668,
          borderRadius: 22,
          overflow: "hidden",
          background: "#fff",
          boxShadow: "0 38px 90px rgba(0,0,0,0.52), 0 0 0 2px rgba(52,211,153,0.28)",
          translate: `${mix(-22, 0, inOp())}px 0px`,
        }}
      >
        <div
          style={{
            height: 34,
            background: "#f1f5f9",
            borderBottom: "1px solid #cbd5e1",
            display: "flex",
            "align-items": "center",
            padding: "0 16px",
            gap: 8,
          }}
        >
          <div style={{ width: 10, height: 10, borderRadius: 99, background: "#f87171" }} />
          <div style={{ width: 10, height: 10, borderRadius: 99, background: "#fbbf24" }} />
          <div style={{ width: 10, height: 10, borderRadius: 99, background: "#34d399" }} />
        </div>
        <img src={p.desktopSrc} style={{ width: 1120, height: 634, display: "block" }} />
      </div>

      {/* Steady calm Sync Pill (zero strobe!) */}
      <div
        style={{
          position: "absolute",
          left: 1020,
          top: 460,
          padding: "14px 26px",
          borderRadius: 999,
          background: "linear-gradient(135deg, #0f766e, #10b981)",
          color: "#ffffff",
          fontFamily: THEME.font,
          fontSize: 22,
          fontWeight: 800,
          boxShadow: "0 0 24px rgba(16, 185, 129, 0.55)",
          border: "2px solid rgba(255,255,255,0.45)",
        }}
      >
        Đồng bộ 12s
      </div>

      {/* Floating Phone Frame */}
      <div
        style={{
          position: "absolute",
          right: 150,
          top: 120,
          width: 348,
          height: 730,
          borderRadius: 48,
          padding: 12,
          background: "linear-gradient(145deg, #334155, #0f172a)",
          boxShadow: "0 42px 96px rgba(0,0,0,0.6), 0 0 0 2px rgba(255,255,255,0.18)",
          translate: `0px ${mix(24, 0, inOp())}px`,
        }}
      >
        <div
          style={{
            position: "absolute",
            top: 20,
            left: 126,
            width: 96,
            height: 20,
            borderRadius: 99,
            background: "#020617",
          }}
        />
        <div style={{ width: 324, height: 706, borderRadius: 38, overflow: "hidden", background: "#fff" }}>
          <img src={p.mobileSrc} style={{ width: 324, height: 706, display: "block", "object-fit": "cover" }} />
        </div>
      </div>
    </div>
  );
}

/** Owner vs Staff security comparison showcase (calm smooth fade & clean glyphs!) */
export function RoleCompareShowcase(p: { imgSrc: string; durationFrames: number }) {
  const f = useFrame();
  const inOp = () => easeInOut(ramp(f(), 0, 18));
  const outOp = () => 1 - easeInOut(ramp(f(), p.durationFrames - 18, p.durationFrames));
  const op = () => inOp() * outOp();
  const rows = [
    { ok: true, badge: "CHO PHÉP", text: "Đặt sân, Nhận sân, Gọi nước & Thu tiền ca trực" },
    { ok: true, badge: "TỰ ĐỘNG", text: "Lưu rõ tên người thu trên từng giao dịch" },
    { ok: false, badge: "ĐÃ KHÓA", text: "Ẩn hoàn toàn Sổ Thu chi & Doanh thu lãi lỗ" },
    { ok: false, badge: "ĐÃ KHÓA", text: "Ẩn Báo cáo, Cài đặt hệ thống & Giá vốn kho" },
    { ok: false, badge: "CHỦ SÂN", text: "Chỉ duy nhất Chủ sân có quyền xóa sửa dữ liệu" },
  ];

  return (
    <div style={{ position: "absolute", inset: 0, opacity: op() }}>
      <div
        style={{
          position: "absolute",
          left: 88,
          top: 156,
          width: 1020,
          height: 604,
          borderRadius: 22,
          overflow: "hidden",
          background: "#fff",
          boxShadow: "0 36px 88px rgba(0,0,0,0.52), 0 0 0 2px rgba(56,189,248,0.3)",
        }}
      >
        <div
          style={{
            height: 30,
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
        <img src={p.imgSrc} style={{ width: 1020, height: 574, display: "block" }} />
      </div>

      <div
        style={{
          position: "absolute",
          right: 88,
          top: 156,
          width: 684,
          padding: "36px 38px",
          borderRadius: 26,
          background: "rgba(255,255,255,0.97)",
          boxShadow: "0 36px 88px rgba(0,0,0,0.48)",
          display: "flex",
          "flex-direction": "column",
          gap: 18,
        }}
      >
        <div style={{ fontFamily: THEME.font, fontSize: 30, fontWeight: 800, color: THEME.ink }}>
          Bảo vệ dữ liệu Chủ sân tuyệt đối
        </div>
        <div style={{ fontFamily: THEME.font, fontSize: 20, color: THEME.muted, lineHeight: 1.45 }}>
          Mọi giao dịch do nhân viên thực hiện đều minh bạch rõ tên người thu trên sổ:
        </div>
        <For each={rows}>
          {(row) => (
            <div
              style={{
                display: "flex",
                "align-items": "center",
                gap: 12,
                padding: "13px 16px",
                borderRadius: 14,
                background: row.ok ? "#ecfdf5" : "#fef2f2",
                border: `1.5px solid ${row.ok ? "#6ee7b7" : "#fca5a5"}`,
                fontFamily: THEME.font,
                fontSize: 19,
                fontWeight: 600,
                color: row.ok ? "#065f46" : "#991b1b",
              }}
            >
              <span
                style={{
                  padding: "3px 9px",
                  borderRadius: 7,
                  background: row.ok ? "#10b981" : "#ef4444",
                  color: "#ffffff",
                  fontSize: 13,
                  fontWeight: 800,
                  whiteSpace: "nowrap",
                }}
              >
                {row.badge}
              </span>
              <span>{row.text}</span>
            </div>
          )}
        </For>
      </div>
    </div>
  );
}

/** Smooth Calm Chapter Bumper (gentle fade + slight slide, zero harsh snap!) */
export function ChapterBumper(p: { num: string; label: string; durationFrames: number }) {
  const f = useFrame();
  const inT = () => easeInOut(ramp(f(), 0, 18));
  const outT = () => 1 - easeInOut(ramp(f(), p.durationFrames - 20, p.durationFrames));

  return (
    <div
      style={{
        position: "absolute",
        left: 96,
        bottom: 138,
        display: "flex",
        "align-items": "center",
        gap: 20,
        padding: "16px 32px 16px 20px",
        borderRadius: 22,
        background: "rgba(4, 22, 18, 0.92)",
        border: "2px solid rgba(52, 211, 153, 0.52)",
        boxShadow: "0 20px 50px rgba(0, 0, 0, 0.45)",
        opacity: inT() * outT(),
        translate: `${mix(-26, 0, inT())}px 0px`,
      }}
    >
      <div
        style={{
          fontFamily: THEME.font,
          fontSize: 54,
          fontWeight: 800,
          color: THEME.mint,
          lineHeight: 1,
        }}
      >
        {p.num}
      </div>
      <div style={{ width: 3, height: 48, background: "rgba(52, 211, 153, 0.5)", borderRadius: 4 }} />
      <div style={{ display: "flex", "flex-direction": "column", gap: 4 }}>
        <div
          style={{
            fontFamily: THEME.font,
            fontSize: 15,
            fontWeight: 700,
            color: THEME.mintSoft,
            letterSpacing: "0.08em",
          }}
        >
          SÂN TRÊN MÂY · CLOUDCOURT
        </div>
        <div
          style={{
            fontFamily: THEME.font,
            fontSize: 30,
            fontWeight: 800,
            color: "#ffffff",
          }}
        >
          {p.label}
        </div>
      </div>
    </div>
  );
}

/** Persistent Top-Left Chapter Badge (mounted ONCE per chapter — rock-steady, ZERO flicker!) */
export function StepHeaderBadge(p: { stepBadge: string; title: string; durationFrames: number }) {
  const f = useFrame();
  const op = () => easeInOut(ramp(f(), 0, 16)) * (1 - easeInOut(ramp(f(), p.durationFrames - 16, p.durationFrames)));
  return (
    <div
      style={{
        position: "absolute",
        top: 22,
        left: 44,
        display: "flex",
        "align-items": "center",
        gap: 14,
        padding: "8px 22px 8px 10px",
        borderRadius: 999,
        background: "rgba(4, 22, 18, 0.88)",
        border: "1.5px solid rgba(52, 211, 153, 0.35)",
        boxShadow: "0 12px 28px rgba(0,0,0,0.35)",
        opacity: op(),
      }}
    >
      <div
        style={{
          padding: "5px 14px",
          borderRadius: 999,
          background: "linear-gradient(135deg, #0f766e, #10b981)",
          color: "#ffffff",
          fontFamily: THEME.font,
          fontSize: 15,
          fontWeight: 800,
          letterSpacing: "0.04em",
        }}
      >
        {p.stepBadge}
      </div>
      <div style={{ fontFamily: THEME.font, fontSize: 19, fontWeight: 700, color: "#f8fafc" }}>
        {p.title}
      </div>
    </div>
  );
}

/** Smooth Cross-Fading Contextual Callout Card (top-right; stays rock-solid if consecutive shots share title!) */
export function CalloutCard(p: {
  callout?: { title: string; detail: string; color?: string };
  durationFrames: number;
  fadeIn?: boolean;
  fadeOut?: boolean;
}) {
  const f = useFrame();
  const inOp = () => (p.fadeIn === false ? 1 : easeInOut(ramp(f(), 0, 16)));
  const outOp = () => (p.fadeOut === false ? 1 : 1 - easeInOut(ramp(f(), p.durationFrames - 16, p.durationFrames)));
  return (
    <Show when={p.callout}>
      <div
        style={{
          position: "absolute",
          top: 20,
          right: 44,
          maxWidth: 500,
          padding: "10px 20px",
          borderRadius: 14,
          background: "rgba(255, 255, 255, 0.96)",
          borderLeft: `6px solid ${p.callout!.color ?? THEME.brandBright}`,
          boxShadow: "0 14px 34px rgba(0, 0, 0, 0.28)",
          opacity: inOp() * outOp(),
        }}
      >
        <div style={{ fontFamily: THEME.font, fontSize: 19, fontWeight: 800, color: THEME.ink }}>
          {p.callout!.title}
        </div>
        <div style={{ fontFamily: THEME.font, fontSize: 15, fontWeight: 500, color: THEME.muted, marginTop: 2 }}>
          {p.callout!.detail}
        </div>
      </div>
    </Show>
  );
}

/** Legacy alias kept for compatibility */
export function TopChrome(p: {
  stepBadge: string;
  title: string;
  callout?: { title: string; detail: string; color?: string };
}) {
  return <CalloutCard callout={p.callout} durationFrames={99999} />;
}

/** Exact cue-locked Vietnamese Subtitle Pill + Live Voice Equalizer Bars driven by useLoudness() */
export function VoiceSubtitleBar(p: {
  cues: Cue[];
  sceneOffsetSec: number; // audio delay inside scene (0.2s)
  globalPct: () => number;
}) {
  const f = useFrame();
  const t = () => f() / FPS - p.sceneOffsetSec;

  const activeCue = () => {
    const cur = t();
    return p.cues.find((c) => cur >= c.start - 0.08 && cur <= c.end + 0.14);
  };

  return (
    <>
      <Show when={activeCue()}>
        <div
          style={{
            position: "absolute",
            left: 110,
            right: 110,
            bottom: 24,
            display: "flex",
            "justify-content": "center",
          }}
        >
          <div
            style={{
              display: "flex",
              "align-items": "center",
              gap: 18,
              maxWidth: 1520,
              padding: "13px 28px 13px 20px",
              borderRadius: 18,
              background: "rgba(4, 22, 18, 0.92)",
              border: "1.5px solid rgba(52, 211, 153, 0.45)",
              boxShadow: "0 16px 40px rgba(0, 0, 0, 0.45)",
            }}
          >
            {/* Static emerald voice pill indicator (zero per-frame text repaint!) */}
            <div
              style={{
                width: 10,
                height: 22,
                borderRadius: 99,
                background: THEME.mint,
              }}
            />
            <div
              style={{
                fontFamily: THEME.font,
                fontSize: 30,
                fontWeight: 600,
                color: "#ffffff",
                lineHeight: 1.32,
                textAlign: "center",
              }}
            >
              {activeCue()!.text}
            </div>
          </div>
        </div>
      </Show>

      {/* Global Timeline Progress Track + GPU scaleX Bar (two separate TOP-LEVEL surfaces!) */}
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 6, background: "rgba(255,255,255,0.12)" }} />
      <div
        style={{
          position: "absolute",
          left: 0,
          bottom: 0,
          width: W,
          height: 6,
          "transform-origin": "0 0",
          scale: `${Math.min(1, Math.max(0.001, p.globalPct()))} 1`,
          background: "linear-gradient(90deg, #0f766e, #34d399)",
        }}
      />
    </>
  );
}

/** Cinematic Hero Intro Scene */
export function IntroHero(p: { desktopSrc: string; mobileSrc: string; durationFrames: number }) {
  const f = useFrame();
  const t = () => f() / FPS;
  const s1 = () => spring(t(), { stiffness: 150, damping: 18 });
  const s2 = () => spring(Math.max(0, t() - 0.25), { stiffness: 140, damping: 18 });
  const s3 = () => spring(Math.max(0, t() - 0.5), { stiffness: 130, damping: 18 });
  const s4 = () => spring(Math.max(0, t() - 0.75), { stiffness: 120, damping: 18 });
  const exit = () => 1 - ramp(f(), p.durationFrames - 14, p.durationFrames);

  return (
    <div style={{ position: "absolute", inset: 0, opacity: exit() }}>
      {/* Left Typography Column */}
      <div
        style={{
          position: "absolute",
          left: 88,
          top: 148,
          width: 790,
          display: "flex",
          "flex-direction": "column",
          gap: 24,
        }}
      >
        <div
          style={{
            display: "inline-flex",
            "align-items": "center",
            gap: 12,
            alignSelf: "flex-start",
            padding: "9px 20px 9px 10px",
            borderRadius: 999,
            background: "rgba(16, 185, 129, 0.16)",
            border: "1.5px solid rgba(52, 211, 153, 0.5)",
            opacity: Math.min(1, s1()),
            translate: `0px ${mix(20, 0, s1())}px`,
          }}
        >
          <div
            style={{
              width: 34,
              height: 34,
              borderRadius: 10,
              background: "linear-gradient(135deg, #0f766e, #10b981)",
              display: "flex",
              "align-items": "center",
              "justify-content": "center",
              color: "#fff",
              fontFamily: THEME.font,
              fontWeight: 800,
              fontSize: 19,
            }}
          >
            S
          </div>
          <span style={{ color: "#a7f3d0", fontFamily: THEME.font, fontSize: 19, fontWeight: 700 }}>
            GOOGLE SHEETS WEBAPP · KHÔNG PHÍ THÁNG
          </span>
        </div>

        <div
          style={{
            fontFamily: THEME.font,
            fontSize: 70,
            lineHeight: 1.12,
            fontWeight: 800,
            color: "#ffffff",
            letterSpacing: "-0.025em",
            opacity: Math.min(1, s2()),
            translate: `0px ${mix(26, 0, s2())}px`,
          }}
        >
          Quản Lý Sân Cầu Lông
          <br />
          <span style={{ color: "#34d399" }}>&amp; Pickleball</span>
          <br />
          Không Sót Một Đồng
        </div>

        <div
          style={{
            fontFamily: THEME.font,
            fontSize: 28,
            lineHeight: 1.45,
            fontWeight: 500,
            color: "#cbd5e1",
            opacity: Math.min(1, s3()),
            translate: `0px ${mix(20, 0, s3())}px`,
          }}
        >
          Trọn bộ <b style={{ color: "#fff" }}>9 bước vận hành thực tế</b> trên{" "}
          <b style={{ color: "#6ee7b7" }}>Sân Trên Mây - CloudCourt</b>: đặt sân 0ms, 50 ngân hàng VietQR, chia
          tiền nhóm, kéo-thả lịch &amp; đồng bộ đa thiết bị.
        </div>

        <div
          style={{
            display: "flex",
            gap: 14,
            marginTop: 6,
            opacity: Math.min(1, s4()),
            translate: `0px ${mix(16, 0, s4())}px`,
          }}
        >
          {["9 Bước Vận Hành", "50 NH VietQR", "Máy Tính & Điện Thoại"].map((label) => (
            <div
              style={{
                padding: "11px 20px",
                borderRadius: 12,
                background: "rgba(255,255,255,0.09)",
                border: "1px solid rgba(255,255,255,0.2)",
                color: "#f8fafc",
                fontFamily: THEME.font,
                fontSize: 20,
                fontWeight: 700,
              }}
            >
              {label}
            </div>
          ))}
        </div>
      </div>

      {/* Right Device Showcase */}
      <div
        style={{
          position: "absolute",
          right: 76,
          top: 158,
          width: 890,
          borderRadius: 22,
          overflow: "hidden",
          background: "#fff",
          boxShadow: "0 44px 100px rgba(0,0,0,0.58), 0 0 0 2px rgba(52,211,153,0.3)",
          opacity: Math.min(1, s3()),
          translate: `${mix(70, 0, s3())}px ${Math.sin(t() * 0.7) * 8}px`,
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
        <img src={p.desktopSrc} style={{ width: 890, height: 500, display: "block" }} />
      </div>

      {/* Foreground Mobile Mockup */}
      <div
        style={{
          position: "absolute",
          right: 745,
          top: 390,
          width: 244,
          height: 508,
          borderRadius: 38,
          padding: 9,
          background: "linear-gradient(145deg, #334155, #0f172a)",
          boxShadow: "0 36px 80px rgba(0,0,0,0.65), 0 0 0 2px rgba(255,255,255,0.2)",
          opacity: Math.min(1, s4()),
          translate: `0px ${mix(60, 0, s4()) + Math.cos(t() * 0.85) * 6}px`,
          rotate: "-4deg",
        }}
      >
        <div style={{ width: 226, height: 490, borderRadius: 30, overflow: "hidden", background: "#fff" }}>
          <img src={p.mobileSrc} style={{ width: 226, height: 490, display: "block", "object-fit": "cover" }} />
        </div>
      </div>
    </div>
  );
}

/** Finale Family Collage Outro */
export function OutroShowcase(p: { cards: { src: string; label: string }[]; durationFrames: number }) {
  const f = useFrame();
  const t = () => f() / FPS;
  const h = () => spring(t(), { stiffness: 150, damping: 18 });
  const exit = () => 1 - easeInOut(ramp(f(), p.durationFrames - 22, p.durationFrames));
  const offsets = [
    { x: -500, y: 0, rot: -5 },
    { x: 0, y: -26, rot: 0 },
    { x: 500, y: 0, rot: 5 },
  ];

  return (
    <div style={{ position: "absolute", inset: 0, opacity: exit() }}>
      {/* Header Brand Wordmark */}
      <div
        style={{
          position: "absolute",
          top: 84,
          left: 0,
          right: 0,
          display: "flex",
          "flex-direction": "column",
          "align-items": "center",
          gap: 14,
          opacity: Math.min(1, h()),
          translate: `0px ${mix(24, 0, h())}px`,
        }}
      >
        <div style={{ display: "flex", "align-items": "center", gap: 16 }}>
            <div
              style={{
                width: 56,
                height: 56,
                borderRadius: 16,
                background: "linear-gradient(135deg, #0f766e, #10b981)",
                display: "flex",
                "align-items": "center",
                "justify-content": "center",
                color: "#fff",
                fontFamily: THEME.font,
                fontSize: 30,
                fontWeight: 800,
                boxShadow: "0 14px 36px rgba(16, 185, 129, 0.45)",
              }}
            >
              M
            </div>
          <div style={{ fontFamily: THEME.font, fontSize: 60, fontWeight: 800, color: "#fff" }}>
            Sân Trên Mây · CloudCourt
          </div>
        </div>
        <div style={{ fontFamily: THEME.font, fontSize: 28, fontWeight: 500, color: "#a7f3d0" }}>
          Quản lý sân Cầu lông &amp; Pickleball chuyên nghiệp ngay trên Google Sheets
        </div>
      </div>

      {/* 3-Card Product Collage */}
      <For each={p.cards}>
        {(card, i) => {
          const cp = () => spring(Math.max(0, t() - 0.3 - i() * 0.16), { stiffness: 140, damping: 16 });
          const off = offsets[i()] ?? offsets[1];
          return (
            <div
              style={{
                position: "absolute",
                left: W / 2 - 235 + off.x * cp(),
                top: 325 + off.y + mix(60, 0, cp()),
                width: 470,
                borderRadius: 20,
                overflow: "hidden",
                background: "#fff",
                boxShadow: "0 34px 80px rgba(0,0,0,0.52), 0 0 0 2px rgba(52,211,153,0.3)",
                opacity: Math.min(1, cp()),
                rotate: `${off.rot}deg`,
                scale: `${mix(0.86, 1, cp())}`,
              }}
            >
              <img src={card.src} style={{ width: 470, height: 264, display: "block" }} />
              <div
                style={{
                  padding: "12px 16px",
                  background: "#0f172a",
                  color: "#fff",
                  fontFamily: THEME.font,
                  fontSize: 21,
                  fontWeight: 700,
                  textAlign: "center",
                }}
              >
                {card.label}
              </div>
            </div>
          );
        }}
      </For>

      {/* Bottom Core Pillars */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 148,
          display: "flex",
          "justify-content": "center",
          gap: 20,
          opacity: Math.min(1, spring(Math.max(0, t() - 0.8), { stiffness: 140, damping: 18 })),
        }}
      >
        {["Phản hồi nhanh 0ms", "Minh bạch từng ca trực", "Toàn quyền Google Sheets"].map((txt) => (
          <div
            style={{
              padding: "13px 26px",
              borderRadius: 999,
              background: "rgba(16, 185, 129, 0.2)",
              border: "1.5px solid rgba(52, 211, 153, 0.5)",
              color: "#ecfdf5",
              fontFamily: THEME.font,
              fontSize: 22,
              fontWeight: 700,
            }}
          >
            {txt}
          </div>
        ))}
      </div>
    </div>
  );
}
