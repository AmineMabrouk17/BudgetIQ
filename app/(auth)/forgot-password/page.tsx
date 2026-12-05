import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/supabase/server";
import ForgotPasswordForm from "./forgot-password-form";

export const metadata: Metadata = {
  title: "Reset password | BudgetIQ",
  description: "Request a password reset link for your BudgetIQ account.",
};

export default async function ForgotPasswordPage() {
  const user = await getUser();
  if (user) redirect("/dashboard");

  return <ForgotPasswordForm />;
}
