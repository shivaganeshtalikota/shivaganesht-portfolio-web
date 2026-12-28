import { ogCard, OG_SIZE, OG_TYPE } from "@/app/_og/card";

export const size = OG_SIZE;
export const contentType = OG_TYPE;
export const alt = "Website design in Hyderabad, in Telugu";

// the card's font has no Telugu letters, so the preview is in English
export default function Image() {
  return ogCard({
    eyebrow: "In Telugu",
    title: "Websites for businesses in Hyderabad.",
    note: "Read about cost, time and ownership in Telugu.",
  });
}
