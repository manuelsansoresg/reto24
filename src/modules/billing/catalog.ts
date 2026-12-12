import { z } from "zod";
import { Temporal } from "@js-temporal/polyfill";
import { periods, snapshot } from "./terms";
export const labels = {
  MONTHLY: "Mensual",
  HALF_YEARLY: "Semestral",
  YEARLY: "Anual",
};
export const features = {
  missions: "Misiones",
  rewards: "Premios",
  reports: "Reportes",
};
export const cycles = Object.keys(periods) as (keyof typeof periods)[];
export function cents(value: unknown) {
  const [whole, fraction = ""] = z
    .string()
    .trim()
    .regex(/^\d{1,7}(?:[.,]\d{1,2})?$/)
    .parse(value)
    .split(/[.,]/);
  return Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
}
export function money(amount: number, currency = "MXN") {
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency,
    currencyDisplay: "code",
  }).format(amount / 100);
}
export function expiry(
  start: Date,
  zone: string,
  period: keyof typeof periods,
) {
  return new Date(
    Temporal.Instant.fromEpochMilliseconds(start.getTime())
      .toZonedDateTimeISO(zone)
      .add({ months: periods[period] }).epochMilliseconds,
  );
}
export function termsOf(terms: unknown) {
  return snapshot({
    ...z.record(z.string(), z.unknown()).parse(terms),
    enabled: true,
  });
}
export function active(
  sub: { startsAt: Date; endsAt: Date } | null,
  now = new Date(),
) {
  return !!sub && sub.startsAt <= now && now < sub.endsAt;
}
export function moduleNames(keys: string[]) {
  return keys.map((k) => features[k as keyof typeof features] ?? k).join(" · ");
}
