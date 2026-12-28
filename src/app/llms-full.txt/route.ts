import { llmsText } from "@/lib/llms";
import { getSiteConfig } from "@/lib/site-config";

// Rebuilt every few minutes so prices and availability set in /admin show up here too.
export const revalidate = 300;

export async function GET() {
  return new Response(llmsText(await getSiteConfig(), true), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=86400",
    },
  });
}
