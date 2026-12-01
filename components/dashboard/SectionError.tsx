"use client";

import { catchError, type ErrorInfo } from "next/error";
import { AlertTriangle, RotateCcw } from "lucide-react";

/**
 * Per-section dashboard boundary.
 *
 * Each streamed section owns its own failure: `catchError` (stable in Next
 * 16.3) wraps children in a framework-aware boundary, so a failed query renders
 * this card in place of that section instead of `app/(dashboard)/error.tsx`
 * replacing the whole dashboard — including the two sections that loaded fine.
 */
function SectionFallback(props: { label: string }, { retry }: ErrorInfo) {
  return (
    <section
      role="alert"
      aria-label={`${props.label} failed to load`}
      className="card w-full border border-base-content/10 bg-base-100 shadow-sm"
    >
      <div className="card-body flex-row flex-wrap items-center gap-3 p-5">
        <AlertTriangle className="h-5 w-5 shrink-0 text-error" aria-hidden />
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-semibold text-base-content">
            {props.label} couldn&apos;t load
          </h2>
          <p className="text-xs text-base-content/70">
            The rest of your dashboard is still up to date.
          </p>
        </div>
        <button type="button" className="btn btn-sm" onClick={() => retry()}>
          <RotateCcw className="h-3.5 w-3.5" aria-hidden />
          Try again
        </button>
      </div>
    </section>
  );
}

export default catchError(SectionFallback);
