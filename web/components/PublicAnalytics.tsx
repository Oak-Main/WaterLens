"use client";

import { useEffect, useState } from "react";
import Script from "next/script";

export function PublicAnalytics() {
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    const url = new URL(window.location.href);
    setEnabled(!["/results", "/pws/search"].includes(url.pathname) && !url.searchParams.has("address"));
  }, []);
  if (!enabled) return null;
  return <>
        <Script src="https://www.googletagmanager.com/gtag/js?id=G-K5NKYS08G7" strategy="afterInteractive" />
        <Script id="ga4-init" strategy="afterInteractive">{`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','G-K5NKYS08G7');`}</Script>
  </>;
}
