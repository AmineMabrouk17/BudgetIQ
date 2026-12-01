"use client";

import { Sparkles } from "lucide-react";
import { useAssistant } from "@/components/ai/assistant-context";
import AddTransactionModal from "@/components/dashboard/AddTransactionModal";

/**
 * The dashboard's two ways to record money.
 *
 * The assistant leads because that is the product: describe the transaction
 * and confirm it. The form stays one click away for people who would rather
 * type the fields themselves.
 */
export default function DashboardActions() {
  const assistant = useAssistant();

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        className="btn btn-primary gap-2"
        onClick={() => assistant?.open()}
      >
        <Sparkles className="h-4 w-4" aria-hidden />
        Ask the assistant
      </button>
      <AddTransactionModal triggerClassName="btn btn-outline" />
    </div>
  );
}
