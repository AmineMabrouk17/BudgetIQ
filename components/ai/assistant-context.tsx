"use client";

import { createContext, useContext } from "react";

/**
 * Lets any dashboard control ask the assistant drawer to open.
 *
 * The drawer lives in the app shell (so the assistant is reachable from every
 * signed-in page), while the controls that open it — the small-screen nav and
 * the empty transaction state — are nested several levels down. A context
 * avoids threading a callback through the shell, the page and the table.
 */
export type AssistantController = { open: () => void };

export const AssistantContext = createContext<AssistantController | null>(null);

/**
 * Returns the controller, or `null` when the drawer is not mounted (a
 * component rendered in isolation, such as a unit test). Callers render the
 * control either way; on its own it simply has nothing to open.
 */
export function useAssistant(): AssistantController | null {
  return useContext(AssistantContext);
}
