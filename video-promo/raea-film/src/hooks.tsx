import { easeInOut, For, mix, ramp, Show, spring, useFrame } from "raea";
import { FPS, H, THEME, W } from "./components";

// Flat GPU-surface-friendly helper: every animated card is a top-level sibling (zero per-frame SVG repaint!)
const BRAND_NAME = "Sân Trên Mây";
const BRAND_EN = "CloudCourt";

function BrandPill(p: { t: () => number; left?: number; top?: number }) {
  const s = () => spring(p.t(), { stiffness: 160, damping: 18 });
  return (
    <div
      style={{
        position: "absolute",
        left: p.left ?? 88,
        top: p.top ?? 76,
        display: "flex",
        "align-items": "center",
        gap: 14,
        padding: "10px 22px 10px 10px",
        borderRadius: 999,
        background: "rgba(16, 185, 129, 0.16)",
        border: "1.5px solid rgba(52, 211, 153, 0.55)",
        opacity: Math.min(1, s()),
        translate: `0px ${mix(18, 0, s())}px`,
      }}
    >
        <div
          style={{
            width: 38,
            height: 38,
            borderRadius: 12,
            background: "linear-gradient(135deg, #0f766e, #10b981)",
            display: "flex",
            "align-items": "center",
            "justify-content": "center",
            color: "#ffffff",
            fontFamily: THEME.font,
            fontSize: 20,
            fontWeight: 800,
          }}
        >
          M
        </div>
      <div style={{ display: "flex", "align-items": "center", gap: 10 }}>
        <span style={{ color: "#ffffff", fontFamily: THEME.font, fontSize: 22, fontWeight: 800 }}>
          {BRAND_NAME}
        </span>
        <span style={{ color: "#6ee7b7", fontFamily: THEME.font, fontSize: 20, fontWeight: 700 }}>
          · {BRAND_EN}
        </span>
      </div>
    </div>
  );
}

/** HOOK 1 — Side-by-side 3-Tier Cost Comparison Table (Khởi tạo · Vận hành · Duy trì) */
export function Hook1CompareCosts(p: { desktopSrc: string; durationFrames: number }) {
  const f = useFrame();
  const t = () => f() / FPS;
  const exit = () => 1 - easeInOut(ramp(f(), p.durationFrames - 20, p.durationFrames));

  const rows = [
    { label: "Khởi tạo & Server", paid: "Tốn phí cài đặt triệu đồng", free: "0 đ — Copy là chạy", at: 1.0 },
    { label: "Vận hành / Mở rộng", paid: "Thêm sân, thêm NV đội giá", free: "0 đ — Không giới hạn", at: 4.5 },
    { label: "Duy trì hàng tháng", paid: "200k–500k+/tháng", free: "0 đ/tháng — Trọn đời", at: 7.5 },
  ];

  const titleS = () => spring(Math.max(0, t() - 0.1), { stiffness: 150, damping: 18 });
  const tblS = () => spring(Math.max(0, t() - 0.4), { stiffness: 140, damping: 18 });
  const winS = () => spring(Math.max(0, t() - 10.2), { stiffness: 135, damping: 18 });

  return (
    <>
      <BrandPill t={t} left={88} top={72} />

      {/* Headline */}
      <div
        style={{
          position: "absolute",
          left: 88,
          top: 156,
          width: 960,
          fontFamily: THEME.font,
          fontSize: 64,
          lineHeight: 1.12,
          fontWeight: 800,
          color: "#ffffff",
          opacity: Math.min(1, titleS()) * exit(),
          translate: `0px ${mix(24, 0, titleS())}px`,
        }}
      >
        Đừng Để Chi Phí Quản Lý
        <br />
        <span style={{ color: "#34d399" }}>Ngốn Lợi Nhuận Sân!</span>
      </div>

      {/* Left Column: Header Table */}
      <div
        style={{
          position: "absolute",
          left: 88,
          top: 342,
          width: 980,
          padding: "16px 28px",
          borderRadius: "18px 18px 0px 0px",
          background: "rgba(15, 23, 42, 0.88)",
          border: "1.5px solid rgba(255,255,255,0.14)",
          display: "flex",
          fontFamily: THEME.font,
          fontSize: 20,
          fontWeight: 700,
          color: "#cbd5e1",
          opacity: Math.min(1, tblS()) * exit(),
        }}
      >
        <div style={{ width: 260 }}>KHOẢN CHI PHÍ</div>
        <div style={{ width: 340, color: "#fca5a5" }}>PHẦN MỀM THUÊ BAO</div>
        <div style={{ width: 340, color: "#6ee7b7" }}>SÂN TRÊN MÂY · CLOUDCOURT</div>
      </div>

      {/* 3 Cost Comparison Rows (each its own top-level GPU surface!) */}
      <For each={rows}>
        {(row, i) => {
          const rs = () => spring(Math.max(0, t() - row.at * 0.65), { stiffness: 150, damping: 18 });
          const glow = () => t() >= 9.0 + i() * 1.1 ? 1 : 0.72;
          return (
            <div
              style={{
                position: "absolute",
                left: 88,
                top: 404 + i() * 116,
                width: 980,
                height: 102,
                padding: "0 28px",
                borderRadius: 16,
                background: "rgba(6, 35, 29, 0.92)",
                border: "1.5px solid rgba(52, 211, 153, 0.35)",
                boxShadow: "0 18px 42px rgba(0,0,0,0.38)",
                display: "flex",
                "align-items": "center",
                opacity: Math.min(1, rs()) * exit(),
                translate: `${mix(-36, 0, rs())}px 0px`,
              }}
            >
              <div style={{ width: 260, fontFamily: THEME.font, fontSize: 24, fontWeight: 700, color: "#ffffff" }}>
                {row.label}
              </div>
              <div style={{ width: 340, fontFamily: THEME.font, fontSize: 21, fontWeight: 600, color: "#fca5a5" }}>
                - {row.paid}
              </div>
              <div
                style={{
                  width: 340,
                  padding: "14px 18px",
                  borderRadius: 12,
                  background: "rgba(16, 185, 129, 0.22)",
                  border: "1.5px solid #34d399",
                  fontFamily: THEME.font,
                  fontSize: 24,
                  fontWeight: 800,
                  color: "#6ee7b7",
                  opacity: glow(),
                }}
              >
                {row.free}
              </div>
            </div>
          );
        }}
      </For>

      {/* Bottom Summary Strip */}
      <div
        style={{
          position: "absolute",
          left: 88,
          top: 766,
          padding: "14px 28px",
          borderRadius: 999,
          background: "linear-gradient(135deg, #0f766e, #10b981)",
          color: "#ffffff",
          fontFamily: THEME.font,
          fontSize: 24,
          fontWeight: 800,
          boxShadow: "0 16px 40px rgba(16, 185, 129, 0.42)",
          opacity: Math.min(1, spring(Math.max(0, t() - 10.5), { stiffness: 150, damping: 18 })) * exit(),
        }}
      >
        Chạy thẳng trên Google Sheets của chính bạn · Mua 1 lần dùng hoài
      </div>

      {/* Right Preview Window */}
      <div
        style={{
          position: "absolute",
          right: 72,
          top: 196,
          width: 720,
          height: 438,
          borderRadius: 22,
          overflow: "hidden",
          background: "#fff",
          boxShadow: "0 40px 96px rgba(0,0,0,0.58), 0 0 0 2px rgba(52,211,153,0.35)",
          opacity: Math.min(1, Math.max(0.25, spring(Math.max(0, t() - 0.6), { stiffness: 120, damping: 18 }))) * exit(),
          translate: `${mix(40, 0, winS())}px 0px`,
        }}
      >
        <div
          style={{
            height: 32,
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
          <span style={{ marginLeft: 10, fontFamily: THEME.font, fontSize: 13, fontWeight: 700, color: "#475569" }}>
            Sân Trên Mây - CloudCourt
          </span>
        </div>
        <img src={p.desktopSrc} style={{ width: 720, height: 406, display: "block" }} />
      </div>
      <div
        style={{
          position: "absolute",
          right: 72,
          top: 660,
          width: 720,
          padding: "20px 26px",
          borderRadius: 18,
          background: "rgba(4, 22, 18, 0.88)",
          border: "1.5px solid rgba(52, 211, 153, 0.35)",
          display: "flex",
          "justify-content": "space-between",
          "align-items": "center",
          opacity: Math.min(1, spring(Math.max(0, t() - 1.5), { stiffness: 140, damping: 18 })) * exit(),
        }}
      >
        <div style={{ fontFamily: THEME.font, fontSize: 22, fontWeight: 700, color: "#e2e8f0" }}>
          Chi phí duy trì mỗi năm:
        </div>
        <div style={{ fontFamily: THEME.font, fontSize: 38, fontWeight: 800, color: "#34d399" }}>
          0 đ / năm
        </div>
      </div>
    </>
  );
}

/** HOOK 2 — Owner Empathy (3 Heavy Investments -> 3 Emerald Zero-Cost Shields) */
export function Hook2OwnerEmpathy(p: { desktopSrc: string; mobileSrc: string; durationFrames: number }) {
  const f = useFrame();
  const t = () => f() / FPS;
  const exit = () => 1 - easeInOut(ramp(f(), p.durationFrames - 20, p.durationFrames));
  const s1 = () => spring(t(), { stiffness: 150, damping: 18 });
  const shields = [
    { num: "0 đ", title: "Cài Server Ban Đầu", desc: "Không tốn phí hạ tầng, không kỹ thuật phức tạp", at: 7.5 },
    { num: "0 đ", title: "Duy Trì Hàng Tháng", desc: "Chạy ngay trên tài khoản Google miễn phí", at: 10.5 },
    { num: "MAX", title: "Không Giới Hạn Sân & NV", desc: "Mở thêm 10 sân, thêm lễ tân vẫn 0 đồng", at: 12.8 },
  ];

  return (
    <>
      <BrandPill t={t} left={88} top={72} />
      <div
        style={{
          position: "absolute",
          left: 88,
          top: 162,
          width: 900,
          fontFamily: THEME.font,
          fontSize: 60,
          lineHeight: 1.14,
          fontWeight: 800,
          color: "#ffffff",
          opacity: Math.min(1, s1()) * exit(),
          translate: `0px ${mix(24, 0, s1())}px`,
        }}
      >
        Vốn Mặt Bằng &amp; Đèn Thảm
        <br />
        <span style={{ color: "#34d399" }}>Đã Đủ Nặng Rồi —</span>
        <br />
        Đừng Gồng Phí Phần Mềm!
      </div>

      {/* 3 Heavy Shield Cards */}
      <For each={shields}>
        {(sh, i) => {
          const sp = () => spring(Math.max(0, t() - sh.at * 0.55), { stiffness: 160, damping: 18 });
          return (
            <div
              style={{
                position: "absolute",
                left: 88,
                top: 432 + i() * 124,
                width: 820,
                height: 108,
                padding: "0 26px",
                borderRadius: 18,
                background: "rgba(6, 35, 29, 0.94)",
                border: "1.5px solid #34d399",
                boxShadow: "0 20px 44px rgba(0,0,0,0.42)",
                display: "flex",
                "align-items": "center",
                gap: 24,
                opacity: Math.min(1, sp()) * exit(),
                translate: `${mix(-40, 0, sp())}px 0px`,
              }}
            >
              <div
                style={{
                  width: 98,
                  height: 68,
                  borderRadius: 14,
                  background: "linear-gradient(135deg, #0f766e, #10b981)",
                  display: "flex",
                  "align-items": "center",
                  "justify-content": "center",
                  fontFamily: THEME.font,
                  fontSize: 34,
                  fontWeight: 800,
                  color: "#ffffff",
                }}
              >
                {sh.num}
              </div>
              <div style={{ display: "flex", "flex-direction": "column", gap: 4 }}>
                <div style={{ fontFamily: THEME.font, fontSize: 27, fontWeight: 800, color: "#ffffff" }}>
                  {sh.title}
                </div>
                <div style={{ fontFamily: THEME.font, fontSize: 20, color: "#a7f3d0" }}>
                  {sh.desc}
                </div>
              </div>
            </div>
          );
        }}
      </For>

      {/* Right Desktop + Phone */}
      <div
        style={{
          position: "absolute",
          right: 72,
          top: 162,
          width: 820,
          height: 492,
          borderRadius: 22,
          overflow: "hidden",
          background: "#fff",
          boxShadow: "0 44px 100px rgba(0,0,0,0.58), 0 0 0 2px rgba(52,211,153,0.32)",
          opacity: Math.min(1, s1()) * exit(),
        }}
      >
        <div
          style={{
            height: 30,
            background: "#f1f5f9",
            borderBottom: "1px solid #cbd5e1",
            display: "flex",
            "align-items": "center",
            padding: "0 12px",
            gap: 8,
          }}
        >
          <div style={{ width: 10, height: 10, borderRadius: 99, background: "#f87171" }} />
          <div style={{ width: 10, height: 10, borderRadius: 99, background: "#fbbf24" }} />
          <div style={{ width: 10, height: 10, borderRadius: 99, background: "#34d399" }} />
        </div>
        <img src={p.desktopSrc} style={{ width: 820, height: 462, display: "block" }} />
      </div>
      <div
        style={{
          position: "absolute",
          right: 720,
          top: 396,
          width: 228,
          height: 472,
          borderRadius: 36,
          padding: 9,
          background: "linear-gradient(145deg, #334155, #0f172a)",
          boxShadow: "0 36px 80px rgba(0,0,0,0.65), 0 0 0 2px rgba(255,255,255,0.2)",
          opacity: Math.min(1, spring(Math.max(0, t() - 0.6), { stiffness: 140, damping: 18 })) * exit(),
          rotate: "-4deg",
        }}
      >
        <div style={{ width: 210, height: 454, borderRadius: 28, overflow: "hidden", background: "#fff" }}>
          <img src={p.mobileSrc} style={{ width: 210, height: 454, display: "block", "object-fit": "cover" }} />
        </div>
      </div>
    </>
  );
}

/** HOOK 3 — Fear of Lock-in & Data Loss -> 100% Google Drive Ownership */
export function Hook3DataOwnership(p: { desktopSrc: string; durationFrames: number }) {
  const f = useFrame();
  const t = () => f() / FPS;
  const exit = () => 1 - easeInOut(ramp(f(), p.durationFrames - 20, p.durationFrames));
  const s1 = () => spring(t(), { stiffness: 160, damping: 18 });
  const flip = () => spring(Math.max(0, t() - 4.2), { stiffness: 150, damping: 18 });

  return (
    <>
      <BrandPill t={t} left={88} top={72} />

      {/* Left Warning Card -> fades softer as green ownership card lands */}
      <div
        style={{
          position: "absolute",
          left: 88,
          top: 174,
          width: 790,
          padding: "36px 40px",
          borderRadius: 26,
          background: "rgba(69, 10, 10, 0.88)",
          border: "2px solid #f87171",
          boxShadow: "0 28px 70px rgba(0,0,0,0.48)",
          opacity: Math.min(1, s1()) * mix(1, 0.48, flip()) * exit(),
          translate: `0px ${mix(26, 0, s1())}px`,
        }}
      >
        <div style={{ fontFamily: THEME.font, fontSize: 22, fontWeight: 700, color: "#fca5a5", letterSpacing: "0.06em" }}>
          RỦI RO PHẦN MỀM THUÊ BAO
        </div>
        <div style={{ fontFamily: THEME.font, fontSize: 44, fontWeight: 800, color: "#ffffff", marginTop: 12, lineHeight: 1.2 }}>
          Ngưng đóng phí 1 tháng:
          <br />
          Khóa sổ &amp; Mất lịch khách?
        </div>
      </div>

      {/* Ownership Solution Card */}
      <div
        style={{
          position: "absolute",
          left: 88,
          top: 432,
          width: 790,
          padding: "38px 40px",
          borderRadius: 26,
          background: "rgba(6, 46, 36, 0.96)",
          border: "2px solid #34d399",
          boxShadow: "0 32px 80px rgba(16, 185, 129, 0.3)",
          opacity: Math.min(1, flip()) * exit(),
          translate: `0px ${mix(40, 0, flip())}px`,
          display: "flex",
          "flex-direction": "column",
          gap: 18,
        }}
      >
        <div style={{ fontFamily: THEME.font, fontSize: 22, fontWeight: 800, color: "#6ee7b7", letterSpacing: "0.06em" }}>
          GIẢI PHÁP SÂN TRÊN MÂY · CLOUDCOURT
        </div>
        <div style={{ fontFamily: THEME.font, fontSize: 44, fontWeight: 800, color: "#ffffff", lineHeight: 1.2 }}>
          100% Dữ Liệu Nằm Trong
          <br />
          <span style={{ color: "#34d399" }}>Google Drive Của Bạn</span>
        </div>
        <div style={{ display: "flex", gap: 14, marginTop: 6 }}>
          {["Khởi tạo gọn", "Server: 0 đ", "Duy trì: 0 đ"].map((txt) => (
            <div
              style={{
                padding: "12px 22px",
                borderRadius: 12,
                background: "rgba(16, 185, 129, 0.25)",
                border: "1.5px solid #34d399",
                fontFamily: THEME.font,
                fontSize: 22,
                fontWeight: 800,
                color: "#ecfdf5",
              }}
            >
              {txt}
            </div>
          ))}
        </div>
      </div>

      {/* Right Preview */}
      <div
        style={{
          position: "absolute",
          right: 72,
          top: 204,
          width: 890,
          height: 534,
          borderRadius: 22,
          overflow: "hidden",
          background: "#fff",
          boxShadow: "0 44px 100px rgba(0,0,0,0.58), 0 0 0 2px rgba(52,211,153,0.35)",
          opacity: Math.min(1, s1()) * exit(),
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
    </>
  );
}

/** HOOK 4 — High-Energy Short Kinetic Typography Punch (~10s) */
export function Hook4FastPunch(p: { desktopSrc: string; durationFrames: number }) {
  const f = useFrame();
  const t = () => f() / FPS;
  const exit = () => 1 - easeInOut(ramp(f(), p.durationFrames - 18, p.durationFrames));
  const p1 = () => spring(t(), { stiffness: 210, damping: 16 });
  const p2 = () => spring(Math.max(0, t() - 1.9), { stiffness: 210, damping: 16 });
  const p3 = () => spring(Math.max(0, t() - 3.6), { stiffness: 190, damping: 17 });
  const badges = [
    { txt: "0 đ SERVER", at: 4.5 },
    { txt: "0 đ PHÍ THÁNG", at: 5.5 },
    { txt: "KHÔNG GIỚI HẠN", at: 6.5 },
  ];

  return (
    <>
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 96,
          display: "flex",
          "flex-direction": "column",
          "align-items": "center",
          gap: 18,
          opacity: exit(),
        }}
      >
        <div
          style={{
            fontFamily: THEME.font,
            fontSize: 44,
            fontWeight: 800,
            color: "#fca5a5",
            opacity: Math.min(1, p1()),
            scale: `${mix(0.8, 1, p1())}`,
          }}
        >
          Thuê Phần Mềm Sân Tốn Tiền Triệu?
        </div>
        <div
          style={{
            fontFamily: THEME.font,
            fontSize: 82,
            fontWeight: 800,
            color: "#34d399",
            letterSpacing: "-0.02em",
            opacity: Math.min(1, p2()),
            scale: `${mix(1.3, 1, p2())}`,
          }}
        >
          QUÊN ĐI!
        </div>
        <div
          style={{
            fontFamily: THEME.font,
            fontSize: 56,
            fontWeight: 800,
            color: "#ffffff",
            opacity: Math.min(1, p3()),
          }}
        >
          Sân Trên Mây · CloudCourt
        </div>
      </div>

      {/* 3 Punch Badges */}
      <For each={badges}>
        {(b, i) => {
          const bs = () => spring(Math.max(0, t() - b.at), { stiffness: 220, damping: 16 });
          return (
            <div
              style={{
                position: "absolute",
                left: 330 + i() * 440,
                top: 400,
                width: 390,
                padding: "24px 20px",
                borderRadius: 20,
                background: "linear-gradient(135deg, #0f766e, #10b981)",
                border: "2px solid #a7f3d0",
                boxShadow: "0 24px 60px rgba(16, 185, 129, 0.45)",
                textAlign: "center",
                fontFamily: THEME.font,
                fontSize: 32,
                fontWeight: 800,
                color: "#ffffff",
                opacity: Math.min(1, bs()) * exit(),
                scale: `${mix(0.65, 1, bs())}`,
              }}
            >
              {b.txt}
            </div>
          );
        }}
      </For>

      {/* Center Zoom Dashboard Peek */}
      <div
        style={{
          position: "absolute",
          left: (W - 760) / 2,
          top: 528,
          width: 760,
          height: 428,
          borderRadius: 20,
          overflow: "hidden",
          background: "#fff",
          boxShadow: "0 36px 90px rgba(0,0,0,0.6), 0 0 0 2px rgba(52,211,153,0.4)",
          opacity: Math.min(1, spring(Math.max(0, t() - 3.2), { stiffness: 150, damping: 18 })) * exit(),
          translate: `0px ${mix(60, 0, spring(Math.max(0, t() - 3.2), { stiffness: 150, damping: 18 }))}px`,
        }}
      >
        <img src={p.desktopSrc} style={{ width: 760, height: 428, display: "block" }} />
      </div>
    </>
  );
}
