import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";

export function paymentConfig() {
  const token = process.env.MP_ACCESS_TOKEN;
  const secret = process.env.MP_WEBHOOK_SECRET;
  const origin = process.env.RETO24_PUBLIC_URL;
  if (!token || !secret || !origin) return null;
  if (!URL.canParse(origin)) return null;
  const url = new URL(origin);
  if (url.protocol !== "https:" || url.username || url.password) return null;
  return { token, secret, origin: url.origin };
}

const orderSchema = z.object({
  id: z.string().regex(/^[a-z0-9]+$/i),
  external_reference: z.string(),
  currency: z.string(),
  status: z.string(),
  status_detail: z.string(),
  total_amount: z.string(),
  total_paid_amount: z.string(),
  checkout_url: z.string().url().optional(),
});
export type Order = z.infer<typeof orderSchema>;
export async function fetchOrder(token: string, id: string) {
  return orderRequest(token, "/" + encodeURIComponent(id));
}
export async function createOrder(token: string, id: string, body: object) {
  return orderRequest(token, "", {
    method: "POST",
    headers: { "X-Idempotency-Key": id },
    body: JSON.stringify(body),
  });
}
async function orderRequest(token: string, path: string, init?: RequestInit) {
  const response = await fetch("https://api.mercadopago.com/v1/orders" + path, {
    ...init,
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(10000),
    headers: {
      Authorization: "Bearer " + token,
      "Content-Type": "application/json",
      ...init?.headers,
    },
  });
  if (!response.ok) throw Error("Mercado Pago HTTP " + response.status);
  return orderSchema.parse(await response.json());
}
export function validSignature(id: string, headers: Headers, secret: string) {
  const requestId = headers.get("x-request-id");
  const parts = new Map(
    (headers.get("x-signature") ?? "").split(",").map((part) => {
      const [key, value] = part.trim().split("=", 2);
      return [key, value] as const;
    }),
  );
  const ts = parts.get("ts");
  const signature = parts.get("v1");
  if (
    !requestId ||
    !ts ||
    !/^\d{10,13}$/.test(ts) ||
    !signature ||
    !/^[a-f0-9]{64}$/i.test(signature)
  )
    return false;
  const manifest = `id:${id.toLowerCase()};request-id:${requestId};ts:${ts};`;
  const expected = createHmac("sha256", secret).update(manifest).digest();
  return timingSafeEqual(expected, Buffer.from(signature, "hex"));
}
