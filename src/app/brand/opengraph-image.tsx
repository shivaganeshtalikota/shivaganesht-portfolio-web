import { ogCard, OG_SIZE, OG_TYPE } from "@/app/_og/card";

export const size = OG_SIZE;
export const contentType = OG_TYPE;
export const alt = "The S, and where to get it.";

export default function Image() {
  return ogCard({
    eyebrow: "Logo and brand",
    title: "The S, and where to get it.",
    note: "SVG, PNG and JPG, with the brand colours.",
  });
}
