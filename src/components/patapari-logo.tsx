import { cn } from "@/lib/utils";

export function PatapariLogo({
  className,
  variant = "crest",
}: {
  className?: string;
  variant?: "crest" | "badge";
}) {
  return (
    <img
      src={variant === "badge" ? "/patapari-icon.png" : "/patapari-logo.png"}
      alt="Logo PATAPARI FC"
      className={cn(
        "shrink-0 select-none object-contain",
        variant === "badge" && "rounded-full object-cover",
        className,
      )}
    />
  );
}
