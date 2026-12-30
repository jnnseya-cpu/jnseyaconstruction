import { brandCard, cardContentType, cardSize } from "@/frontend/og/card";
import { getCompany, getServicePage, getServices } from "@/shared/cms";

export const alt = "A service from Nseya Group Construction, Birmingham";
export const size = cardSize;
export const contentType = cardContentType;

export function generateStaticParams() {
  return getServices().filter((s) => s.company !== "etablix" && getServicePage(s.slug)).map((s) => ({ slug: s.slug }));
}

export default async function OpengraphImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const s = getServices().find((x) => x.slug === slug);
  if (!s || s.company === "etablix") return brandCard({ title: "Build with certainty", kicker: "Nseya Group Construction" });
  return brandCard({ title: s.name, kicker: `${getCompany(s.company).name} · Part of Nseya Group Construction`, accent: s.company });
}
