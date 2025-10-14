// src/utils/aiParsing.ts
// Helper utilities to safely parse LLM "rich" JSON outputs while providing
// defensive fallbacks so the app never crashes on malformed responses.

export type ParsedResult<T = any> = {
  ok: boolean;
  data?: T;
  raw?: string;
  error?: string;
  mode?: string;
};

/** Attempt to parse JSON. If it fails, try to repair minor trailing commas. */
export function safeParseJSON(input: string): ParsedResult {
  const trimmed = (input || "").trim();
  if (!trimmed) return { ok: false, raw: input, error: "empty" };
  try {
    return { ok: true, data: JSON.parse(trimmed), raw: input };
  } catch (e: any) {
    // naive small repairs
    let repaired = trimmed
      // remove leading/trailing code fences if present
      .replace(/^```(json)?/i, "")
      .replace(/```$/i, "")
      // remove trailing commas before } or ]
      .replace(/,\s*([}\]])/g, "$1");
    if (repaired !== trimmed) {
      try {
        return { ok: true, data: JSON.parse(repaired), raw: input }; 
      } catch {}
    }
    return { ok: false, raw: input, error: e?.message || "parse_error" };
  }
}

/** Merge fallback shape with parsed data (parsed values override fallback). */
export function mergeWithFallback<T extends object>(fallback: T, parsed?: any): T {
  if (!parsed || typeof parsed !== "object") return fallback;
  return { ...(fallback as any), ...(parsed as any) };
}

/** Extract a safe itinerary structure out of raw AI response. */
export function extractItinerary(raw: any): { days: any[]; mode?: string } {
  if (!raw) return { days: [], mode: "none" };
  if (Array.isArray(raw.days)) return { days: raw.days, mode: raw.mode };
  // If LLM returned a big text blob, wrap in a single day for display
  if (typeof raw.itinerary === "string") {
    return { days: [{ day: 1, notes: raw.itinerary }], mode: raw.mode || "plain" };
  }
  return { days: [], mode: raw.mode };
}

/** Extract pros/cons summary gracefully. */
export function extractReviewSummary(raw: any): { pros: string[]; cons: string[]; sentiment?: any; keywords?: string[]; mode?: string } {
  if (!raw) return { pros: [], cons: [] };
  if (raw.summary && typeof raw.summary === "string") {
    return { pros: [raw.summary], cons: [], mode: raw.mode };
  }
  const pros = raw.pros || raw.summary?.pros || [];
  const cons = raw.cons || raw.summary?.cons || [];
  return { pros, cons, sentiment: raw.sentiment, keywords: raw.keywords, mode: raw.mode };
}

/** Extract destination guide sections. */
export function extractDestinationGuide(raw: any): { overview?: string; guide?: any; mode?: string } {
  if (!raw) return { };
  if (raw.overview || raw.whenToVisit || raw.topAreas) return { ...raw };
  if (raw.guide) return { overview: typeof raw.guide === "string" ? raw.guide : undefined, guide: raw.guide, mode: raw.mode };
  return { guide: raw, mode: raw.mode };
}
