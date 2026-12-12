import { z } from "zod";
export const periods = { MONTHLY: 1, HALF_YEARLY: 6, YEARLY: 12 } as const;
const offer = z.object({
  enabled: z.literal(true),
  period: z.enum(["MONTHLY", "HALF_YEARLY", "YEARLY"]),
  amountMinor: z.int().nonnegative().max(4294967295),
  currency: z.string().regex(/^[A-Z]{3}$/),
  plan: z.object({
    name: z.string().min(1),
    modules: z.array(z.string().min(1)),
    maxChildren: z.int().positive(),
  }),
});
export function snapshot(input: unknown) {
  const { enabled, ...terms } = offer.parse(input);
  return terms;
}
// Fecha civil de la familia. Siempre se calcula desde el inicio original.
export function dueDate(
  start: string,
  period: keyof typeof periods,
  cycle = 1,
) {
  z.iso.date().parse(start);
  z.int().positive().parse(cycle);
  const date = new Date(start + "T00:00:00Z");
  const day = date.getUTCDate();
  date.setUTCMonth(date.getUTCMonth() + periods[period] * cycle, 1);
  const last = new Date(date);
  last.setUTCMonth(last.getUTCMonth() + 1, 0);
  date.setUTCDate(Math.min(day, last.getUTCDate()));
  return date.toISOString().slice(0, 10);
}
