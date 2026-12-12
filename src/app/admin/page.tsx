import "./admin.css";
import { currentAdult } from "@/modules/families/access";
import { redirect } from "next/navigation";
import { Panel } from "@/components/Panel";
import { db } from "@/lib/db";
import { savePlan } from "@/modules/billing/actions";
import {
  cycles,
  labels,
  features,
  money,
  termsOf,
  active,
} from "@/modules/billing/catalog";
import type { Plan, Price } from "@prisma/client";
function Editor({ plan }: { plan?: Plan & { prices: Price[] } }) {
  return (
    <form action={savePlan}>
      <input type="hidden" name="id" value={plan?.id ?? ""} />
      <div className="row">
        <label>
          Nombre del plan
          <input
            name="name"
            required
            maxLength={80}
            defaultValue={plan?.name}
          />
        </label>
        <label>
          Máximo de hijos
          <input
            name="limit"
            required
            type="number"
            min="1"
            max="999"
            defaultValue={plan?.maxChildren ?? 2}
          />
        </label>
      </div>
      <fieldset>
        <legend>Módulos incluidos</legend>
        {Object.entries(features).map(([key, label]) => (
          <label className="option" key={key}>
            <input
              type="checkbox"
              name="modules"
              value={key}
              defaultChecked={
                plan
                  ? Array.isArray(plan.modules) && plan.modules.includes(key)
                  : key === "missions"
              }
            />
            {label}
          </label>
        ))}
      </fieldset>
      <p>
        Precio total en MXN por periodo. Deja vacío para desactivar una opción.
        Usa 0 para ofrecerla gratis.
      </p>
      <div className="row">
        {cycles.map((period) => {
          const price = plan?.prices.find(
            (x) => x.period === period && x.enabled,
          );
          return (
            <label key={period}>
              {labels[period]}
              <input
                inputMode="decimal"
                name={period}
                pattern="[0-9]{1,7}([.,][0-9]{1,2})?"
                placeholder="Desactivado"
                defaultValue={price ? (price.amountMinor / 100).toFixed(2) : ""}
              />
            </label>
          );
        })}
      </div>
      <button>{plan ? "Guardar cambios" : "Crear plan"}</button>
    </form>
  );
}
const messages = new Map([
  [
    "saved",
    "Plan guardado. Las suscripciones vigentes conservan sus condiciones.",
  ],
  [
    "invalid",
    "No se guardó. Revisa que el nombre sea único, los precios válidos y elige al menos un módulo.",
  ],
]);
export default async function Admin({
  searchParams,
}: {
  searchParams: Promise<{ msg?: string }>;
}) {
  const adult = await currentAdult();
  if (!adult?.isAdmin) redirect("/familia");
  const message = messages.get((await searchParams).msg ?? "");
  const [plans, families, purchases, pendingCount] = await Promise.all([
    db().plan.findMany({
      include: { prices: { where: { currency: "MXN" } } },
      orderBy: { name: "asc" },
    }),
    db().family.findMany({
      select: {
        id: true,
        name: true,
        timezone: true,
        subscription: true,
        members: {
          where: { role: "OWNER" },
          select: { adult: { select: { email: true } } },
        },
      },
      orderBy: { name: "asc" },
    }),
    db().purchase.findMany({
      take: 25,
      orderBy: { createdAt: "desc" },
      include: { family: { select: { name: true } } },
    }),
    db().purchase.count({ where: { state: "PENDING" } }),
  ]);
  return (
    <Panel title="Planes y suscripciones" admin>
      {message && <p role="status">{message}</p>}
      <div className="stats">
        {[
          [
            "Planes publicados",
            plans.filter((p) => p.prices.some((x) => x.enabled)).length,
          ],
          ["Familias", families.length],
          [
            "Suscripciones activas",
            families.filter((f) => active(f.subscription)).length,
          ],
          ["Pagos pendientes", pendingCount],
        ].map(([name, count]) => (
          <div key={name}>
            <strong>{count}</strong>
            {name}
          </div>
        ))}
      </div>
      <div className="desk">
        <section id="catalogo">
          <h2>Planes</h2>
          <details open={!plans.length}>
            <summary>＋ Nuevo plan</summary>
            <Editor />
          </details>
          {plans.map((p) => (
            <details key={p.id}>
              <summary>
                {p.name} · {p.prices.filter((x) => x.enabled).length} tarifas
                activas
              </summary>
              <div className="rates">
                {p.prices
                  .filter((x) => x.enabled)
                  .map((x) => (
                    <span key={x.id}>
                      {labels[x.period]} · {money(x.amountMinor)}
                    </span>
                  ))}
              </div>
              <Editor plan={p} />
            </details>
          ))}
        </section>
        <div>
          <section id="familias">
            <h2>Familias</h2>
            {!families.length && <p>Aún no hay familias registradas.</p>}
            {families.map((f) => (
              <article key={f.id}>
                <h3>{f.name}</h3>
                <small>{f.members.map((m) => m.adult.email).join(", ")}</small>
                <p>
                  {f.subscription
                    ? termsOf(f.subscription.terms).plan.name +
                      " · " +
                      (active(f.subscription) ? "Activa" : "Vencida")
                    : "Sin suscripción"}
                </p>
              </article>
            ))}
          </section>
          <section id="pagos">
            <h2>Últimos pagos</h2>
            {!purchases.length && <p>Aún no hay compras registradas.</p>}
            {purchases.map((p) => {
              const terms = termsOf(p.terms);
              return (
                <article key={p.id}>
                  <h3>{p.family.name}</h3>
                  <p>
                    {terms.plan.name} · {labels[terms.period]} ·{" "}
                    {money(terms.amountMinor)}
                  </p>
                  <p>
                    {
                      {
                        PENDING: "Pendiente",
                        ACTIVE: "Confirmado",
                        CLOSED: "Sin pago",
                        REVIEW: "Requiere revisión",
                      }[p.state]
                    }
                  </p>
                  {p.providerId && <small>Orden {p.providerId}</small>}
                </article>
              );
            })}
          </section>
        </div>
      </div>
    </Panel>
  );
}
