"use client";

import Script from "next/script";
import { useEffect } from "react";
import { GA_EVENTS, track } from "@/lib/track";

/**
 * Google Analytics 4 for the public site.
 *
 * Mounted in the (site) layout only, so the admin area is never tracked.
 * Page views (including client-side navigations) come from GA4's own
 * "enhanced measurement"; this component adds one site-wide listener for
 * WhatsApp and phone taps, so every such link counts without each one having
 * to remember to call `track`.
 *
 * Nothing loads without NEXT_PUBLIC_GA_ID, and nothing loads on localhost, so
 * development and test runs never pollute the real numbers.
 */
export default function Analytics({ gaId }: { gaId?: string }) {
  useEffect(() => {
    if (!gaId) return;
    function onClick(e: MouseEvent) {
      const a = (e.target as Element | null)?.closest?.("a[href]");
      if (!a) return;
      const href = a.getAttribute("href") ?? "";
      if (/^https?:\/\/(wa\.me|api\.whatsapp\.com|chat\.whatsapp\.com)/i.test(href)) {
        track(GA_EVENTS.clickWhatsApp);
      } else if (href.startsWith("tel:")) {
        track(GA_EVENTS.clickCall);
      }
    }
    document.addEventListener("click", onClick, { capture: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, [gaId]);

  if (!gaId) return null;

  return (
    <>
      <Script id="ga-init" strategy="afterInteractive">
        {`(function(){
  var h = location.hostname;
  if (h === "localhost" || h === "127.0.0.1" || /^192\\.168\\./.test(h)) return;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function(){ dataLayer.push(arguments); };
  gtag("js", new Date());
  gtag("config", ${JSON.stringify(gaId)});
  var s = document.createElement("script");
  s.async = true;
  s.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(${JSON.stringify(gaId)});
  document.head.appendChild(s);
})();`}
      </Script>
    </>
  );
}
