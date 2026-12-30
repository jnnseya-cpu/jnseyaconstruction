import { brandCard, cardContentType, cardSize } from "@/frontend/og/card";
import { getCompany } from "@/shared/cms";

export const alt = "Nseya Consultancy, part of Nseya Group Construction, Birmingham";
export const size = cardSize;
export const contentType = cardContentType;

export default function OpengraphImage() {
  const c = getCompany("consultancy");
  return brandCard({ title: c.tagline, kicker: `${c.name} · Part of Nseya Group Construction`, accent: "consultancy" });
}
