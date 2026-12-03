import { ImageResponse } from "next/og";
import { logoDataUrl } from "@/lib/brand-icon";

/**
 * The preview card for Concept Lab links (WhatsApp, Telegram, Google
 * Discover, X). Dark "lab zone" ground with the Acumen red glow, so a lab
 * link is recognisable at a glance next to the site's white card. The logo
 * sits on a white pill because it is a dark wordmark and must not be
 * recoloured (SRS 3.2).
 */
export const OG_SIZE = { width: 1200, height: 630 };

export async function labOgCard(opts: {
  eyebrow: string;
  title: string;
  tagline: string;
  chips: string[];
}): Promise<ImageResponse> {
  const logo = await logoDataUrl();
  const titleSize = opts.title.length > 44 ? 58 : opts.title.length > 30 ? 66 : 76;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "56px 64px",
          background:
            "radial-gradient(55% 75% at 92% 0%, rgba(227,30,36,0.42), transparent 62%), radial-gradient(40% 55% at 0% 100%, rgba(251,191,36,0.13), transparent 60%), #121011",
          color: "#FFFFFF",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              fontSize: 24,
              fontWeight: 700,
              letterSpacing: 4,
              textTransform: "uppercase",
              color: "#FF8A8D",
            }}
          >
            <div style={{ display: "flex", width: 14, height: 14, borderRadius: 999, background: "#E31E24" }} />
            {opts.eyebrow}
          </div>
          <div style={{ display: "flex", background: "#FFFFFF", borderRadius: 18, padding: "10px 18px" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={logo} alt="" width={200} height={Math.round((200 * 440) / 1103)} />
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ display: "flex", fontSize: titleSize, fontWeight: 800, lineHeight: 1.05, letterSpacing: -1.5 }}>
            {opts.title}
          </div>
          <div style={{ display: "flex", fontSize: 30, lineHeight: 1.3, color: "rgba(255,255,255,0.72)", maxWidth: 1000 }}>
            {opts.tagline}
          </div>
        </div>

        <div style={{ display: "flex", gap: 14 }}>
          {opts.chips.map((c, i) => (
            <div
              key={c}
              style={{
                display: "flex",
                borderRadius: 999,
                padding: "12px 24px",
                fontSize: 24,
                fontWeight: 700,
                background: i === 0 ? "#E31E24" : "rgba(255,255,255,0.1)",
                border: i === 0 ? "none" : "1px solid rgba(255,255,255,0.22)",
                color: "#FFFFFF",
              }}
            >
              {c}
            </div>
          ))}
        </div>
      </div>
    ),
    OG_SIZE,
  );
}
