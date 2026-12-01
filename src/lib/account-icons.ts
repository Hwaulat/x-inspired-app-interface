import { Banknote, CreditCard, Smartphone, Wallet } from "lucide-react";

import type { AccountType } from "@/lib/database.types";

export function getAccountIconComponent(type: AccountType | string) {
  if (type === "cash") return Banknote;
  if (type === "ewallet") return Smartphone;
  if (type === "credit_card") return CreditCard;
  return Wallet;
}
