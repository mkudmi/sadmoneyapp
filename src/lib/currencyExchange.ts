import type { Transaction } from "./api";
import { rub } from "./money";

export function exchangeSourceCurrency(tx: Transaction): string {
  return tx.source_currency ?? "RUB";
}

export function isRubleExchangeOutflow(tx: Transaction): boolean {
  return tx.type === "currency_exchange" && exchangeSourceCurrency(tx) === "RUB";
}

/** Keep existing chart and market cache keys for exchanges paid in RUB. */
export function exchangeRateKey(received: string, paid: string): string {
  return paid === "RUB" ? received : `${received}:${paid}`;
}

export function formatExchangeAmounts(tx: Transaction): string {
  const format = (amount: number, code: string) => code === "RUB" ? rub(amount) : `${(amount / 100).toLocaleString("ru-RU")} ${code}`;
  return `${format(tx.amount, exchangeSourceCurrency(tx))} → ${format(tx.foreign_amount ?? 0, tx.currency ?? "RUB")}`;
}
