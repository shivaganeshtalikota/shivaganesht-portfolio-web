import { ogCard, OG_SIZE, OG_TYPE } from "@/app/_og/card";

export const size = OG_SIZE;
export const contentType = OG_TYPE;
export const alt = "A website that brings in customers. Live in weeks, not months.";

export default function Image() {
  return ogCard({
    eyebrow: "Websites & apps · Hyderabad",
    title: "A website that brings in customers.",
    note: "Live in weeks. Free quote in 24 hours. Live work: phonerevive.in, viplconstructions.com",
  });
}
