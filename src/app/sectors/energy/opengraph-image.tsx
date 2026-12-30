import { brandCard, cardContentType, cardSize } from "@/frontend/og/card";

export const alt = "Energy and grid construction from Nseya Group Construction";
export const size = cardSize;
export const contentType = cardContentType;

export default function OpengraphImage() {
  return brandCard({ title: "Grid-ready sites. Energised on time.", kicker: "Substations · Cable routes · Renewables · Storage" });
}
