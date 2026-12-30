import { brandCard, cardContentType, cardSize } from "@/frontend/og/card";

export const alt = "Nseya Group Construction: Consultancy, ETABLIX and Construction, Birmingham";
export const size = cardSize;
export const contentType = cardContentType;

export default function OpengraphImage() {
  return brandCard({ title: "Build with certainty", kicker: "Consultancy · ETABLIX site services · Construction" });
}
