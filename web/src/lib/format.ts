import { CURRENCY_CODE } from "@/lib/env";

const integerFormat = new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 });
const moneyFormatters = new Map<string, Intl.NumberFormat>();
const dateTimeFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });
const relativeFormat = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

function getMoneyFormatter(currencyCode: string): Intl.NumberFormat {
  const code = currencyCode.toUpperCase();
  let formatter = moneyFormatters.get(code);
  if (!formatter) {
    try {
      formatter = new Intl.NumberFormat(undefined, { style: "currency", currency: code });
    } catch {
      formatter = new Intl.NumberFormat(undefined, { style: "currency", currency: CURRENCY_CODE });
    }
    moneyFormatters.set(code, formatter);
  }
  return formatter;
}

export function formatCount(value: number): string {
  return integerFormat.format(value);
}

export function formatMoney(value: number, currencyCode: string = CURRENCY_CODE): string {
  return getMoneyFormatter(currencyCode).format(value);
}

export function formatSignedCount(value: number): string {
  return value > 0 ? `+${formatCount(value)}` : formatCount(value).replace("-", "\u2212");
}

export function formatDateTime(isoDate: string): string {
  return dateTimeFormat.format(new Date(isoDate));
}

export function formatRelative(isoDate: string, now: Date = new Date()): string {
  const elapsedMs = new Date(isoDate).getTime() - now.getTime();
  const absoluteMs = Math.abs(elapsedMs);
  if (absoluteMs < HOUR_MS) return relativeFormat.format(Math.round(elapsedMs / MINUTE_MS), "minute");
  if (absoluteMs < DAY_MS) return relativeFormat.format(Math.round(elapsedMs / HOUR_MS), "hour");
  return relativeFormat.format(Math.round(elapsedMs / DAY_MS), "day");
}
