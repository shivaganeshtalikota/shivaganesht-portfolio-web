"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { recordView } from "@/lib/track";

/* Counts each page view for the admin's Overview and Links tabs. */
export function VisitCounter() {
  const path = usePathname();
  useEffect(() => {
    if (!path.startsWith("/admin")) recordView();
  }, [path]);
  return null;
}
