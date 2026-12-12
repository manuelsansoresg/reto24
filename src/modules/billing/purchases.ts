import "server-only";
import { db } from "@/lib/db";
import { Prisma } from "@prisma/client";
import { cents, expiry, labels, termsOf } from "./catalog";
import { snapshot } from "./terms";
import {
  createOrder,
  fetchOrder,
  paymentConfig,
  type Order,
} from "./mercadopago";

export async function checkout(
  adult: { id: string; email: string },
  familyId: string,
  priceId: string,
  amount: string,
) {
  const purchase = await db().$transaction(
    async (tx) => {
      const family = await tx.family.findFirstOrThrow({
        where: {
          id: familyId,
          members: { some: { adultId: adult.id, role: "OWNER" } },
        },
        include: { subscription: true, _count: { select: { children: true } } },
      });
      const now = new Date();
      if (family.subscription && family.subscription.endsAt > now)
        throw Error("Suscripción vigente");
      const existing = await tx.purchase.findUnique({
        where: { pendingFamily: familyId },
      });
      if (existing) return existing;
      const price = await tx.price.findFirstOrThrow({
        where: { id: priceId, currency: "MXN", enabled: true },
        include: { plan: true },
      });
      const terms = snapshot(price);
      if (
        String(terms.amountMinor) !== amount ||
        family._count.children > terms.plan.maxChildren
      ) {
        throw Error("Tarifa o límite diferente");
      }
      if (terms.amountMinor > 0 && !paymentConfig())
        throw Error("Pagos sin configurar");
      return tx.purchase.create({
        data: {
          familyId,
          priceId,
          buyerEmail: adult.email,
          pendingFamily: familyId,
          terms,
        },
      });
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
  );

  const terms = termsOf(purchase.terms);
  if (terms.amountMinor === 0) {
    await completePurchase(purchase.id);
    return "/familia?orden=" + purchase.id;
  }
  const config = paymentConfig();
  if (!config) throw Error("Pagos sin configurar");
  const returning = config.origin + "/familia?orden=" + purchase.id;
  const total = (terms.amountMinor / 100).toFixed(2);
  const order = purchase.providerId
    ? await fetchOrder(config.token, purchase.providerId)
    : await createOrder(config.token, purchase.id, {
        type: "online",
        processing_mode: "manual",
        external_reference: purchase.id,
        total_amount: total,
        expiration_time: "P1D",
        payer: { email: purchase.buyerEmail },
        items: [
          {
            title: (terms.plan.name + " · " + labels[terms.period]).slice(
              0,
              100,
            ),
            unit_price: total,
            quantity: 1,
          },
        ],
        config: {
          online: {
            success_url: returning,
            pending_url: returning,
            failure_url: returning,
            auto_return: "approved",
          },
        },
      });
  if (
    order.external_reference !== purchase.id ||
    order.currency !== terms.currency ||
    cents(order.total_amount) !== terms.amountMinor
  )
    throw Error("Orden inconsistente");
  await db().purchase.updateMany({
    where: { id: purchase.id, providerId: null },
    data: { providerId: order.id },
  });
  if (order.status !== "created") return returning;
  if (!order.checkout_url) throw Error("Falta URL del checkout");
  const url = new URL(order.checkout_url);
  if (
    url.protocol !== "https:" ||
    !/^(?:[a-z0-9-]+\.)?mercadopago\.com(?:\.mx)?$/.test(url.hostname)
  )
    throw Error("Dominio de checkout inválido");
  return url.href;
}

export async function completePurchase(id: string, order?: Order) {
  await db().$transaction(
    async (tx) => {
      const purchase = await tx.purchase.findUnique({
        where: { id },
        include: { family: { include: { subscription: true } } },
      });
      if (!purchase) return;
      const terms = termsOf(purchase.terms);
      if (order) {
        if (
          order.external_reference !== id ||
          (purchase.providerId && purchase.providerId !== order.id) ||
          order.currency !== terms.currency ||
          cents(order.total_amount) !== terms.amountMinor ||
          terms.amountMinor === 0
        )
          return;
        if (
          ["refunded", "charged_back", "partially_refunded"].includes(
            order.status,
          ) &&
          purchase.completedAt
        ) {
          await tx.purchase.update({
            where: { id },
            data: { state: "REVIEW" },
          });
          return;
        }
        if (purchase.state !== "PENDING") return;
        if (
          ["expired", "canceled", "cancelled", "failed", "refunded"].includes(
            order.status,
          ) &&
          cents(order.total_paid_amount) === 0
        ) {
          await tx.purchase.update({
            where: { id },
            data: {
              state: "CLOSED",
              pendingFamily: null,
              providerId: order.id,
            },
          });
          return;
        }
        if (
          order.status !== "processed" ||
          order.status_detail !== "accredited" ||
          cents(order.total_paid_amount) !== terms.amountMinor
        )
          return;
      } else if (terms.amountMinor !== 0 || purchase.state !== "PENDING")
        return;

      const completedAt = new Date();
      const claim = await tx.purchase.updateMany({
        where: { id, state: "PENDING" },
        data: {
          state: "ACTIVE",
          pendingFamily: null,
          completedAt,
          ...(order && { providerId: order.id }),
        },
      });
      if (!claim.count) return;
      const currentEnd = purchase.family.subscription?.endsAt;
      const anchor =
        currentEnd && currentEnd > completedAt ? currentEnd : completedAt;
      const startsAt =
        currentEnd && currentEnd > completedAt
          ? purchase.family.subscription!.startsAt
          : completedAt;
      const data = {
        priceId: purchase.priceId,
        renewal: "MANUAL" as const,
        terms: purchase.terms as Prisma.InputJsonValue,
        startsAt,
        endsAt: expiry(anchor, purchase.family.timezone, terms.period),
      };
      await tx.subscription.upsert({
        where: { familyId: purchase.familyId },
        create: { ...data, familyId: purchase.familyId },
        update: data,
      });
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
  );
}
