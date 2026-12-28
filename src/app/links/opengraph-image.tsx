import { ogCard, OG_SIZE, OG_TYPE } from "@/app/_og/card";

export const size = OG_SIZE;
export const contentType = OG_TYPE;
export const alt = "Everything I do, in one place.";

export default function Image() {
  return ogCard({
    eyebrow: "Links",
    title: "Everything I do, in one place.",
    note: "Websites, talks, matriXO, and where to find me.",
  });
}
