"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { Prisma } from "@prisma/client";
import { currentAdult, requireAdmin } from "@/modules/families/access";
import { snapshot } from "./terms";
import { cycles, cents, expiry, features } from "./catalog";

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
export async function activate(form: FormData) {
  const admin = await requireAdmin();
  try {
    const familyId = z.string().min(1).parse(form.get("family"));
    const priceId = z.string().min(1).parse(form.get("price"));
    await db().$transaction(
      async (tx) => {
        const family = await tx.family.findUniqueOrThrow({
          where: { id: familyId },
          include: {
            subscription: true,
            _count: { select: { children: true } },
          },
        });
        const price = await tx.price.findUniqueOrThrow({
          where: { id: priceId },
          include: { plan: true },
        });
        const terms = snapshot(price);
        const startsAt = new Date();
        if (
          (family.subscription && family.subscription.endsAt > startsAt) ||
          family._count.children > terms.plan.maxChildren ||
          price.currency !== "MXN"
        )
          throw Error();
        const entry = {
          terms,
          startsAt,
          endsAt: expiry(startsAt, family.timezone, price.period),
        };
        const data = { ...entry, priceId, renewal: "MANUAL" as const };
        await tx.subscription.upsert({
          where: { familyId },
          create: { familyId, ...data },
          update: data,
        });
        await tx.family.update({
          where: { id: familyId },
          data: { requestedPlan: Prisma.DbNull },
        });
        await tx.activation.create({
          data: { ...entry, familyId, adminId: admin.id },
        });
      },
      { isolationLevel: "Serializable" },
    );
  } catch {
    redirect("/admin?msg=blocked");
  }
  redirect("/admin?msg=activated");
}

export async function requestPlan(form: FormData) {
  const adult = await currentAdult();
  if (!adult) redirect("/?acceso=1");
  const id = z.string().parse(form.get("family"));
  const priceId = z.string().parse(form.get("price"));
  const result = await db().$transaction(async (tx) => {
    const price = await tx.price.findFirst({
      where: { id: priceId, enabled: true, currency: "MXN" },
      include: { plan: true },
    });
    if (!price || String(price.amountMinor) !== form.get("amount"))
      return false;
    const updated = await tx.family.updateMany({
      where: {
        id,
        members: { some: { adultId: adult.id, role: "OWNER" } },
        OR: [
          { subscription: null },
          { subscription: { endsAt: { lte: new Date() } } },
        ],
      },
      data: { requestedPlan: { ...snapshot(price), priceId } },
    });
    return updated.count === 1;
  });
  redirect(result ? "/familia" : "/familia?tarifa=invalid");
}
