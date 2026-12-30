import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";

/**
 * Link preview card for WhatsApp, LinkedIn, Facebook and X (1200×630), shared by
 * every page that has its own card. Brand logo and type only: no photography,
 * so nothing implies completed work.
 */
export const cardSize = { width: 1200, height: 630 };
export const cardContentType = "image/png";

const accents = { group: "#1BA996", consultancy: "#1BA996", construction: "#1E5AA8", etablix: "#F2A20C" } as const;

const asset = (...p: string[]) => readFile(path.join(process.cwd(), ...p));

export async function brandCard({ title, kicker, accent = "group" }: { title: string; kicker: string; accent?: keyof typeof accents }) {
  const [logo, plex400, plex600] = await Promise.all([
    asset("public", "brand", "nseya-group-logo-on-dark.png"),
    asset("node_modules", "@fontsource", "ibm-plex-sans", "files", "ibm-plex-sans-latin-400-normal.woff"),
    asset("node_modules", "@fontsource", "ibm-plex-sans", "files", "ibm-plex-sans-latin-600-normal.woff"),
  ]);
  const logoSrc = `data:image/png;base64,${logo.toString("base64")}`;
  const size = title.length > 48 ? 56 : 68;

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#0E2A3B", color: "#FFFFFF", padding: "72px 80px", fontFamily: "IBM Plex Sans" }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- ImageResponse renders plain <img>, not next/image */}
        <img src={logoSrc} width={400} height={149} alt="" />
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: size, fontWeight: 600, lineHeight: 1.1 }}>{title}</div>
          <div style={{ fontSize: 32, color: "#E6E8EA", marginTop: 20 }}>{kicker}</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", fontSize: 28, color: "#E6E8EA" }}>
          <div style={{ width: 56, height: 6, background: accents[accent], marginRight: 20 }} />
          www.nseyagroup.com · Birmingham
        </div>
      </div>
    ),
    {
      ...cardSize,
      fonts: [
        { name: "IBM Plex Sans", data: plex400, weight: 400, style: "normal" },
        { name: "IBM Plex Sans", data: plex600, weight: 600, style: "normal" },
      ],
    },
  );
}
