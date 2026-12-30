import { brandCard, cardContentType, cardSize } from "@/frontend/og/card";
import { getCompany } from "@/shared/cms";

export const alt = "Nseya Construction, part of Nseya Group Construction, Birmingham";
export const size = cardSize;
export const contentType = cardContentType;

export default function OpengraphImage() {
  const c = getCompany("construction");
  return brandCard({ title: c.tagline, kicker: `${c.name} · Part of Nseya Group Construction`, accent: "construction" });
}
