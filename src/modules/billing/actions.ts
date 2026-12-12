"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { checkout } from "./purchases";
import { currentAdult, requireAdmin } from "@/modules/families/access";
import { cycles, cents, features } from "./catalog";

export async function savePlan(form: FormData) {
  await requireAdmin();
  try {
    const id = z
      .string()
      .max(191)
      .parse(form.get("id") ?? "");
    const data = {
      name: z.string().trim().min(1).max(80).parse(form.get("name")),
      maxChildren: z.coerce
        .number()
        .int()
        .min(1)
        .max(999)
        .parse(form.get("limit")),
      modules: z
        .array(z.enum(featuresKeys()))
        .min(1)
        .parse(form.getAll("modules")),
    };
    const prices = cycles.map((period) => {
      const raw = form.get(period);
      return {
        period,
        enabled: raw !== "" && raw !== null,
        amountMinor: raw === "" || raw === null ? 0 : cents(raw),
      };
    });
    await db().$transaction(async (tx) => {
      const plan = id
        ? await tx.plan.update({ where: { id }, data })
        : await tx.plan.create({ data });
      for (const p of prices) {
        const key = { planId: plan.id, period: p.period, currency: "MXN" };
        await tx.price.upsert({
          where: { planId_period_currency: key },
          create: { ...key, ...p },
          update: p.enabled ? p : { enabled: false },
        });
      }
    });
  } catch {
    redirect("/admin?msg=invalid");
  }
  redirect("/admin?msg=saved");
}
function featuresKeys() {
  return Object.keys(features) as [string, ...string[]];
}
export async function buyPlan(form: FormData) {
  const adult = await currentAdult();
  if (!adult) redirect("/?acceso=1");
  const input = z
    .object({
      family: z.string().min(1).max(191),
      price: z.string().min(1).max(191),
      amount: z.string().regex(/^\d{1,10}$/),
    })
    .safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/familia?compra=error");
  const { family, price, amount } = input.data;
  let url: string;
  try {
    url = await checkout(adult, family, price, amount);
  } catch {
    redirect("/familia?compra=error&tarifa=" + encodeURIComponent(price));
  }
  redirect(url);
}
