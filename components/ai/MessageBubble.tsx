"use client";

import { Mic } from "lucide-react";
import type { ParsedTransactionAction } from "@/lib/gemini";
import TransactionActionCard from "@/components/ai/TransactionActionCard";
import MarkdownMessage from "@/components/ai/MarkdownMessage";
import styles from "@/components/ai/chat.module.css";

export default function MessageBubble({
  role,
  text,
  actions,
  error,
  viaVoice,
}: {
  role: "user" | "assistant";
  text: string;
  actions?: ParsedTransactionAction[];
  error?: boolean;
  /** True when the message started as a recorded voice note. */
  viaVoice?: boolean;
}) {
  if (role === "user") {
    return (
      <div className={styles.userBubble}>
        {viaVoice && (
          <div className={styles.voiceNote}>
            <Mic className="h-3 w-3" aria-hidden="true" />
            Voice note
          </div>
        )}
        {text}
      </div>
    );
  }

  return (
    <>
      <div className={styles.assistantBubble + " " + (error ? styles.errorBubble : "")}>
        {error ? text : <MarkdownMessage text={text} />}
      </div>
      {/* Outside the chat grid: the card is wider than a bubble, and as a
          sibling it squeezes the bubble into a one-word column. */}
      {actions && actions.length > 0 && (
        <TransactionActionCard actions={actions} />
      )}
    </>
  );
}
