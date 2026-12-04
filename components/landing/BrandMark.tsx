import Logo from "@/components/Logo";

/**
 * The landing wordmark: the BudgetIQ ribbon mark set beside the product name.
 */
export default function BrandMark({
  theme = "auto",
}: {
  /** Pin the mark on surfaces that stay light or dark in both themes. */
  theme?: "auto" | "light" | "dark";
}) {
  return (
    <span className="inline-flex items-center gap-2.5 font-display text-[1.15rem] font-bold tracking-[-0.03em]">
      <Logo alt="" className="h-7 w-auto shrink-0" theme={theme} />
      BudgetIQ
    </span>
  );
}
