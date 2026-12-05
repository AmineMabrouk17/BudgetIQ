import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/supabase/server";
import ResetPasswordForm from "./reset-password-form";

export const metadata: Metadata = {
  title: "Choose a new password | BudgetIQ",
  description: "Set a new password for your BudgetIQ account.",
};

export default async function ResetPasswordPage() {
  const user = await getUser();
  if (!user) redirect("/forgot-password");

  return <ResetPasswordForm />;
}
