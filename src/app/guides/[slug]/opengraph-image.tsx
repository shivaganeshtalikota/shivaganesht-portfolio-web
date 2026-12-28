import { ogCard, OG_SIZE, OG_TYPE } from "@/app/_og/card";
import { getGuide } from "@/data/guides";

export const size = OG_SIZE;
export const contentType = OG_TYPE;
export const alt = "A website guide by Shiva Ganesh Talikota";

export default async function OgImage({ params }: { params: Promise<{ slug: string }> }) {
  const g = getGuide((await params).slug);
  return ogCard({
    eyebrow: "Website guide",
    title: g?.h1 ?? "Website guides",
    note: "Plain answers for business owners in Hyderabad.",
  });
}
