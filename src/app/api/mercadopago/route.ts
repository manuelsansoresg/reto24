import {
  paymentConfig,
  validSignature,
  fetchOrder,
} from "@/modules/billing/mercadopago";
import { completePurchase } from "@/modules/billing/purchases";

export async function POST(request: Request) {
  const config = paymentConfig();
  if (!config) return new Response(null, { status: 503 });
  const params = new URL(request.url).searchParams;
  const id = params.get("data.id");
  if (
    !id ||
    !/^ORD[A-Z0-9]{1,90}$/i.test(id) ||
    !validSignature(id, request.headers, config.secret)
  )
    return new Response(null, { status: 401 });
  try {
    const order = await fetchOrder(config.token, id);
    if (order.id.toLowerCase() !== id.toLowerCase())
      return new Response(null, { status: 400 });
    await completePurchase(order.external_reference, order);
    return new Response(null, { status: 204 });
  } catch {
    return new Response(null, { status: 503 });
  }
}
