import { requestPlan } from "@/modules/billing/actions";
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
  searchParams: Promise<{ tarifa?: string }>;
}) {
  const adult = await currentAdult();
  if (!adult) redirect("/");
  const { tarifa } = await searchParams;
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
          requestedPlan: true,
          timezone: true,
          subscription: true,
        },
      },
    },
  });
  return (
    <Panel title="Mi familia" admin={adult.isAdmin}>
      {memberships.map(({ family, role }) => {
        const sub = family.subscription;
        const terms = sub && termsOf(sub.terms);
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
              <p>Tu familia aún no tiene un plan asignado.</p>
            )}
            {role === "OWNER" && family.requestedPlan != null && (
              <p role="status">
                Solicitud pendiente · {termsOf(family.requestedPlan).plan.name}{" "}
                · {labels[termsOf(family.requestedPlan).period]}
              </p>
            )}
            {tarifa &&
              (!offer ? (
                <p>
                  Tarifa no disponible. <a href="/#planes">Ver planes</a>
                </p>
              ) : active(sub) ? (
                <p>Podrás elegir otro plan al vencer tu suscripción.</p>
              ) : role === "OWNER" ? (
                <form action={requestPlan}>
                  <input type="hidden" name="family" value={family.id} />
                  <input type="hidden" name="price" value={offer.id} />
                  <input
                    type="hidden"
                    name="amount"
                    value={offer.amountMinor}
                  />
                  <h3>
                    {offer.plan.name} · {labels[offer.period]}
                  </h3>
                  <p>
                    {money(offer.amountMinor)} · Activación manual sin cargo
                    automático.
                  </p>
                  <button>Solicitar plan</button>
                </form>
              ) : (
                <p>Solo el titular puede solicitar el plan.</p>
              ))}
          </section>
        );
      })}
    </Panel>
  );
}
