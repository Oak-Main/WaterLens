"use client";

import { useEffect, useId, useState } from "react";

const EXAMPLES = [
  { label: "Flint, MI", address: "48503" },
  { label: "Newark, NJ", address: "07102" },
  { label: "Austin, TX", address: "78701" },
];

const WEBMCP_TOOL_NAME = "lookup_epa_water_system_by_zip";
const WEBMCP_TOOL_DESCRIPTION =
  "Look up candidate US community water systems by five-digit ZIP code. Returns structured JSON with candidate PWSIDs, multi-system warnings, EPA records for the first candidate (lead and copper, violations, PFAS survey results), and EPA LCRI 0.010 mg/L (10 ppb) 90th-percentile Lead Action Level reference context. Street addresses are stripped client-side and never transmitted.";
const WEBMCP_ZIP_PARAM_DESCRIPTION =
  "Five-digit US ZIP code (e.g., 48503 or 07102). Leave out street address; only the five-digit ZIP code is sent.";

type WebMcpSubmitEvent = Event & {
  agentInvoked?: boolean;
  respondWith?: (response: Promise<unknown> | unknown) => void;
};

export default function AddressSearch({
  variant = "hero",
  align = "center",
  tone = "light",
  initialAddress = "",
  label = "Water system ZIP lookup",
  webMcpTool,
}: {
  variant?: "hero" | "compact";
  align?: "start" | "center";
  /** `dark` re-styles the chrome for use on an inverse band. */
  tone?: "light" | "dark";
  initialAddress?: string;
  /** Unique when more than one search landmark appears on the same page. */
  label?: string;
  /** Expose WebMCP declarative tool attributes on the primary form (strictly without toolautosubmit). */
  webMcpTool?: boolean;
}) {
  const enableWebMcp = webMcpTool ?? variant === "hero";

  const [address, setAddress] = useState(initialAddress);
  const [error, setError] = useState<string | null>(null);
  const [focused, setFocused] = useState(false);
  const [pendingExample, setPendingExample] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    const reset = () => setPending(false);
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);
  const errorId = useId();
  const inputId = useId();

  useEffect(() => {
    if (!pending) setPendingExample(null);
  }, [pending]);

  // "/" anywhere focuses the lookup — the one interaction power users repeat.
  // Ignored while typing in any other field so it never swallows input.
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) return;
      const active = document.activeElement;
      if (
        active instanceof HTMLElement &&
        (active.tagName === "INPUT" ||
          active.tagName === "TEXTAREA" ||
          active.tagName === "SELECT" ||
          active.isContentEditable)
      ) {
        return;
      }
      event.preventDefault();
      document.getElementById(inputId)?.focus();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [inputId]);

  async function go(addr: string) {
    // Only a terminal ZIP may leave the device, even if a full address was pasted.
    const zip = addr.trim().match(/(?:^|[\s,])(\d{5})(?:-\d{4})?$/)?.[1];
    if (!zip) {
      setError("Enter a five-digit ZIP code. Leave out your street address.");
      document.getElementById(inputId)?.focus();
      return;
    }
    setError(null);
    setAddress(zip);
    setPending(true);
    try {
      const response = await fetch("/api/report", {
        method: "POST", credentials: "same-origin", cache: "no-store", referrerPolicy: "no-referrer",
        headers: { "Content-Type": "application/json" }, body: JSON.stringify({ zip }),
      });
      if (!response.ok) throw new Error("Report unavailable");
      window.location.assign("/results");
    } catch {
      setPending(false);
      setError("Couldn’t open your report. Please try again or check the water systems directory.");
    }
  }

  async function lookupForAgent(rawInput: string) {
    const zip = rawInput.trim().match(/(?:^|[\s,])(\d{5})(?:-\d{4})?$/)?.[1];
    if (!zip) {
      return {
        tool: WEBMCP_TOOL_NAME,
        status: "invalid_input",
        error: "A five-digit US ZIP code is required. Street addresses are not transmitted.",
      };
    }
    try {
      const response = await fetch(`/api/lookup?address=${encodeURIComponent(zip)}`, {
        method: "GET",
        credentials: "same-origin",
        cache: "no-store",
        referrerPolicy: "no-referrer",
      });
      if (!response.ok) {
        return {
          tool: WEBMCP_TOOL_NAME,
          zip,
          status: "error",
          http_status: response.status,
          error: "The ZIP lookup returned an error.",
        };
      }
      const data = await response.json();
      return {
        tool: WEBMCP_TOOL_NAME,
        zip,
        resolution: data?.meta?.resolution ?? "NONE",
        registry_status: data?.meta?.registry_status ?? "unavailable",
        primary_candidate: data?.utility ?? null,
        candidates: Array.isArray(data?.candidates) ? data.candidates : [],
        primary_candidate_records: data?.records ?? null,
        data_freshness: data?.data_freshness ?? null,
        sources: Array.isArray(data?.sources) ? data.sources : [],
        multi_system_warning: Boolean(data?.multi_system_warning),
        multi_system_count: data?.multi_system_count ?? null,
        epa_lcri_reference: {
          lead_action_level_mg_l: 0.01,
          lead_action_level_ppb: 10,
          lead_mclg_mg_l: 0,
          basis: "90th-percentile tap monitoring Action Level (not a federal MCL)",
          effective_date: "2027-11-01",
          source_url:
            "https://www.epa.gov/ground-water-and-drinking-water/lead-and-copper-rule-improvements",
        },
        disclaimers: Array.isArray(data?.disclaimers) ? data.disclaimers : [],
      };
    } catch {
      return {
        tool: WEBMCP_TOOL_NAME,
        zip,
        status: "error",
        error: "Unable to reach the TapToGlass lookup.",
      };
    }
  }

  const dark = tone === "dark";

  return (
    <div className={variant === "hero" ? "w-full max-w-2xl" : "w-full"}>
      <form
        toolname={enableWebMcp ? WEBMCP_TOOL_NAME : undefined}
        tooldescription={enableWebMcp ? WEBMCP_TOOL_DESCRIPTION : undefined}
        onSubmit={(e) => {
          e.preventDefault();
          const formZip = new FormData(e.currentTarget).get("zip");
          const submittedValue =
            typeof formZip === "string" && formZip.trim().length > 0
              ? formZip
              : address;
          const nativeEvent = e.nativeEvent as WebMcpSubmitEvent;
          if (
            nativeEvent.agentInvoked &&
            typeof nativeEvent.respondWith === "function"
          ) {
            nativeEvent.respondWith(lookupForAgent(submittedValue));
            return;
          }
          go(submittedValue);
        }}
        className={`rounded-2xl border p-2 transition-[border-color,box-shadow] duration-200 focus-within:ring-2 focus-within:ring-brand-400/40 ${
          variant === "hero" ? "gradient-ring" : ""
        } ${
          dark
            ? "border-white/15 bg-white/[0.07] focus-within:border-brand-300"
            : `border-ink-200 bg-surface-raised focus-within:border-brand-300 dark:border-white/15 ${
                variant === "hero" ? "shadow-lift" : "shadow-card"
              }`
        }`}
        role="search"
        aria-label={label}
      >
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="group flex flex-1 items-center gap-3 px-3">
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
              className={`shrink-0 transition-colors ${
                dark ? "text-brand-200/70" : "text-ink-400"
              }`}
            >
              <path d="M12 21s-6.5-5.7-6.5-10.2A6.5 6.5 0 0 1 18.5 10.8C18.5 15.3 12 21 12 21Z" stroke="currentColor" strokeWidth="1.6" />
              <circle cx="12" cy="10.5" r="2.4" stroke="currentColor" strokeWidth="1.6" />
            </svg>
            <label htmlFor={inputId} className="sr-only">
              Five-digit ZIP code
            </label>
            <input
              id={inputId}
              name="zip"
              toolparamdescription={enableWebMcp ? WEBMCP_ZIP_PARAM_DESCRIPTION : undefined}
              value={address}
              onChange={(e) => {
                setAddress(e.target.value);
                if (error) setError(null);
              }}
              inputMode="numeric"
              autoComplete="postal-code"
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? errorId : undefined}
              placeholder="Five-digit ZIP code"
              aria-keyshortcuts="/"
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              className={`w-full bg-transparent py-3 text-base focus:outline-none ${
                dark
                  ? "text-white placeholder:text-brand-200/60"
                  : "text-ink-900 placeholder:text-ink-500 dark:text-white dark:placeholder:text-ink-400"
              }`}
            />
            {variant === "hero" && !focused && address.length === 0 ? (
              <span
                aria-hidden="true"
                className="kbd hidden shrink-0 sm:inline-flex"
                title="Press / to search"
              >
                /
              </span>
            ) : null}
          </div>
          <button
            type="submit"
            disabled={pending}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-600 px-6 py-3 text-sm font-semibold text-white transition-[background-color,transform] duration-150 hover:bg-brand-700 active:scale-[0.97] disabled:opacity-60 motion-reduce:active:scale-100 dark:bg-brand-500 dark:hover:bg-brand-400"
          >
            {pending ? (
              <>
                <span
                  aria-hidden="true"
                  className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white"
                />
                Checking…
              </>
            ) : (
              "Check my water"
            )}
          </button>
        </div>
      </form>

      {error ? (
        <p
          id={errorId}
          role="alert"
          className={`mt-2 text-sm ${dark ? "text-caution-200" : "text-caution-800 dark:text-caution-200"}`}
        >
          {error}
        </p>
      ) : null}

      <p className={`mt-3 text-sm ${dark ? "text-brand-100" : "text-ink-600 dark:text-ink-300"}`}>
        Only your ZIP code is sent. A five-minute cookie keeps it out of your report link.
      </p>

      {variant === "hero" && (
        <div
          className={`mt-4 flex flex-wrap items-center gap-2 ${
            align === "center" ? "justify-center" : "justify-start"
          }`}
        >
          <span
            className={`text-xs font-medium ${
              dark ? "text-brand-200/80" : "text-ink-500 dark:text-ink-400"
            }`}
          >
            Try an example
          </span>
          {EXAMPLES.map((ex) => (
            <button
              key={ex.label}
              type="button"
              disabled={pending}
              onClick={() => {
                setAddress(ex.address);
                setPendingExample(ex.label);
                go(ex.address);
              }}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-[background-color,border-color,color,transform] duration-150 hover:border-brand-400/60 active:scale-[0.97] disabled:opacity-50 motion-reduce:active:scale-100 ${
                dark
                  ? "border-white/20 bg-white/[0.05] text-brand-100 hover:bg-white/10"
                  : "border-ink-200 bg-surface-raised text-ink-600 hover:border-brand-300 hover:text-brand-700 dark:border-white/15 dark:text-ink-300 dark:hover:text-brand-200"
              }`}
            >
              {ex.label}
              {pendingExample === ex.label ? (
                <span
                  aria-hidden="true"
                  className="inline-block h-3 w-3 animate-spin rounded-full border-2 border-current border-t-transparent"
                />
              ) : null}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
