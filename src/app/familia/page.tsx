import { buyPlan } from "@/modules/billing/actions";
import { paymentConfig } from "@/modules/billing/mercadopago";
import { periods } from "@/modules/billing/terms";
import { currentAdult } from "@/modules/families/access";
import { redirect } from "next/navigation";
import { Panel } from "@/components/Panel";
import { db } from "@/lib/db";
import {
  active,
  termsOf,
  money,
  labels,
  moduleNames,
} from "@/modules/billing/catalog";
export default async function Family({
  searchParams,
}: {
  searchParams: Promise<{ tarifa?: string; orden?: string; compra?: string }>;
}) {
  const { tarifa, orden, compra } = await searchParams;
  const adult = await currentAdult();
  if (!adult)
    redirect(
      "/?acceso=1" + (tarifa ? "&tarifa=" + encodeURIComponent(tarifa) : ""),
    );
  const paymentsReady = !!paymentConfig();
  const offer = tarifa
    ? await db().price.findFirst({
        where: { id: tarifa, enabled: true, currency: "MXN" },
        include: { plan: true },
      })
    : null;
  const memberships = await db().membership.findMany({
    where: { adultId: adult.id },
    select: {
      role: true,
      family: {
        select: {
          name: true,
          id: true,
          purchases: {
            where: {
              OR: [{ state: "PENDING" }, ...(orden ? [{ id: orden }] : [])],
            },
            orderBy: { createdAt: "desc" },
            take: 2,
          },
          timezone: true,
          subscription: true,
        },
      },
    },
  });
  return (
    <Panel title="Mi familia" admin={adult.isAdmin}>
      {compra === "error" && (
        <p role="alert">
          No se pudo abrir el pago. Revisa la tarifa e inténtalo de nuevo.
        </p>
      )}
      {memberships.map(({ family, role }) => {
        const sub = family.subscription;
        const terms = sub && termsOf(sub.terms);
        const pending = family.purchases.find((p) => p.state === "PENDING");
        const returned = family.purchases.find((p) => p.id === orden);
        const pendingTerms = pending && termsOf(pending.terms);
        const selection = pending
          ? { id: pending.priceId, ...pendingTerms! }
          : offer;
        return (
          <section key={family.id}>
            <small>{role === "OWNER" ? "Titular" : "Tutor"}</small>
            <h2>{family.name}</h2>
            {sub && terms ? (
              <>
                <span className="badge">
                  {active(sub) ? "Activa" : "Vencida"}
                </span>
                <h3>
                  {terms.plan.name} · {labels[terms.period]}
                </h3>
                <p>
                  {moduleNames(terms.plan.modules)} · Hasta{" "}
                  {terms.plan.maxChildren} perfiles infantiles
                </p>
                {role === "OWNER" && (
                  <p>
                    {money(terms.amountMinor, terms.currency)} · Renovación
                    manual
                  </p>
                )}
                <p>
                  Fin del periodo ·{" "}
                  {sub.endsAt.toLocaleString("es-MX", {
                    timeZone: family.timezone,
                    dateStyle: "long",
                    timeStyle: "short",
                  })}
                </p>
              </>
            ) : (
              <p>Tu familia aún no tiene un plan activo.</p>
            )}
            {role === "OWNER" && returned && (
              <p role="status">
                {
                  {
                    ACTIVE: "Pago confirmado. Tu plan está activo.",
                    PENDING:
                      "Pago pendiente de confirmación. Actualiza esta página en unos momentos.",
                    CLOSED: "La orden se cerró sin completar el pago.",
                    REVIEW: "Esta compra está en revisión.",
                  }[returned.state]
                }
              </p>
            )}
            {role === "OWNER" &&
            !active(sub) &&
            selection &&
            (tarifa || pending) ? (
              <form action={buyPlan}>
                <input type="hidden" name="family" value={family.id} />
                <input type="hidden" name="price" value={selection.id} />
                <input
                  type="hidden"
                  name="amount"
                  value={selection.amountMinor}
                />
                <h3>
                  {selection.plan.name} · {labels[selection.period]}
                </h3>
                <p>
                  {money(selection.amountMinor)} por {periods[selection.period]}{" "}
                  {periods[selection.period] === 1 ? "mes" : "meses"}.
                  Renovación manual.
                </p>
                {!paymentsReady && selection.amountMinor > 0 && (
                  <p>Los pagos en línea aún no están habilitados.</p>
                )}
                <button disabled={!paymentsReady && selection.amountMinor > 0}>
                  {selection.amountMinor === 0
                    ? "Activar plan gratis"
                    : pending
                      ? "Consultar o continuar pago"
                      : "Pagar con Mercado Pago"}
                </button>
              </form>
            ) : (
              !active(sub) &&
              role === "OWNER" && (
                <p>
                  <a href="/#planes">Ver planes disponibles</a>
                </p>
              )
            )}
          </section>
        );
      })}
    </Panel>
  );
}
