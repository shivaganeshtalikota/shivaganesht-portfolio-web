import { ogCard, OG_SIZE, OG_TYPE } from "@/app/_og/card";

export const size = OG_SIZE;
export const contentType = OG_TYPE;
export const alt = "Website guides for small businesses";

export default function Image() {
  return ogCard({
    eyebrow: "Website guides",
    title: "Before you pay for a website.",
    note: "What it costs in Hyderabad, what to ask, and when you don't need one.",
  });
}
