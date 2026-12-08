"use client";

import { useEffect } from "react";

/* Pages like /hire and /admin stand on their own: no site nav, footer,
   3D field or intro. A script in <head> sets data-bare on first paint for
   these paths; this keeps it right when you arrive by client navigation. */
export function BareMode() {
  useEffect(() => {
    const d = document.documentElement;
    d.setAttribute("data-bare", "");
    d.setAttribute("data-intro", "done");
    return () => d.removeAttribute("data-bare");
  }, []);
  return null;
}
