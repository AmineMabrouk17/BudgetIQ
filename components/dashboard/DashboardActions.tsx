"use client";

import { Sparkles } from "lucide-react";
import { useAssistant } from "@/components/ai/assistant-context";
import AddTransactionModal from "@/components/dashboard/AddTransactionModal";
import styles from "@/components/dashboard/dashboard.module.css";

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
    <div className={styles.actions}>
      <button
        type="button"
        className={styles.actionPrimary}
        onClick={() => assistant?.open()}
      >
        <Sparkles className="h-4 w-4" aria-hidden />
        Ask the assistant
      </button>
      <AddTransactionModal triggerClassName={styles.actionSecondary} />
    </div>
  );
}
