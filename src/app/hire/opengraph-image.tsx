import { ogCard, OG_SIZE, OG_TYPE } from "@/app/_og/card";

export const size = OG_SIZE;
export const contentType = OG_TYPE;
export const alt = "A website that brings in customers. Live in days, not months.";

export default function Image() {
  return ogCard({
    eyebrow: "Websites & apps · Hyderabad",
    title: "A website that brings in customers.",
    note: "One-page sites in 24 hours. Free quote in 24 hours. Live work: phonerevive.in, viplconstructions.com",
  });
}
