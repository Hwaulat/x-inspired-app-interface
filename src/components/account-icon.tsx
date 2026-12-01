import type { AccountType } from "@/lib/database.types";
import { getAccountIconComponent } from "@/lib/account-icons";

export function AccountIcon({
  type,
  className = "size-[18px]",
}: {
  type: AccountType | string;
  className?: string;
}) {
  const Icon = getAccountIconComponent(type);
  return <Icon className={className} strokeWidth={1.8} />;
}
