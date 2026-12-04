import Image from "next/image";

type LogoProps = {
  /** Sizing and layout, e.g. `h-9 w-auto`. The default fits a navbar. */
  className?: string;
  /** Empty when the mark sits beside the "BudgetIQ" wordmark. */
  alt?: string;
  priority?: boolean;
  /**
   * `auto` follows the app theme. Surfaces that stay light (or dark) in both
   * themes — the auth stage and the landing footer card — pin their mark.
   */
  theme?: "auto" | "light" | "dark";
};

const SIZE = 512;

/**
 * The BudgetIQ mark, one asset per theme. Both are rendered and CSS picks the
 * visible one from the server-set `data-theme`, so there is no hydration
 * flash and the system preference still works before a theme is chosen.
 */
export default function Logo({
  className = "h-9 w-auto",
  alt = "BudgetIQ",
  priority = false,
  theme = "auto",
}: LogoProps) {
  const visibility =
    theme === "light"
      ? { light: "block", dark: "hidden" }
      : theme === "dark"
        ? { light: "hidden", dark: "block" }
        : { light: "block dark:hidden", dark: "hidden dark:block" };

  return (
    <>
      <Image
        src="/logo-light.png"
        alt={alt}
        width={SIZE}
        height={SIZE}
        priority={priority}
        className={`${visibility.light} object-contain ${className}`}
      />
      <Image
        src="/logo-dark.png"
        alt={alt}
        width={SIZE}
        height={SIZE}
        priority={priority}
        className={`${visibility.dark} object-contain ${className}`}
      />
    </>
  );
}
