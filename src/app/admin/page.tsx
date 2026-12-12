import "./admin.css";
import { currentAdult } from "@/modules/families/access";
import { redirect } from "next/navigation";
import { Panel } from "@/components/Panel";
import { db } from "@/lib/db";
import { savePlan, activate } from "@/modules/billing/actions";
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
  ["activated", "Suscripción activada."],
  [
    "blocked",
    "No se pudo activar. Revisa la vigencia, la tarifa y el límite de hijos.",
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
  const [plans, families] = await Promise.all([
    db().plan.findMany({
      include: { prices: { where: { currency: "MXN" } } },
      orderBy: { name: "asc" },
    }),
    db().family.findMany({
      select: {
        id: true,
        name: true,
        requestedPlan: true,
        timezone: true,
        subscription: true,
        members: {
          where: { role: "OWNER" },
          select: { adult: { select: { email: true } } },
        },
      },
      orderBy: { name: "asc" },
    }),
  ]);
  const options = plans.flatMap((p) =>
    p.prices
      .filter((x) => x.enabled)
      .map((x) => (
        <option key={x.id} value={x.id}>
          {p.name} · {labels[x.period]} · {money(x.amountMinor)}
        </option>
      )),
  );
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
          ["Solicitudes", families.filter((f) => f.requestedPlan).length],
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
        <section id="familias">
          <h2>Familias</h2>
          <p>
            La activación comienza hoy. La renovación es manual y no se realiza
            ningún cobro.
          </p>
          {!families.length && <p>Aún no hay familias registradas.</p>}
          {families.map((f) => {
            const sub = f.subscription;
            return (
              <article key={f.id}>
                <h3>{f.name}</h3>
                {f.requestedPlan != null && (
                  <p role="status">
                    Solicita {termsOf(f.requestedPlan).plan.name} ·{" "}
                    {labels[termsOf(f.requestedPlan).period]} ·{" "}
                    {money(termsOf(f.requestedPlan).amountMinor)}
                  </p>
                )}
                <small>{f.members.map((m) => m.adult.email).join(", ")}</small>
                {sub ? (
                  <p>
                    {termsOf(sub.terms).plan.name} ·{" "}
                    {active(sub) ? "Vence" : "Venció"} el{" "}
                    {sub.endsAt.toLocaleDateString("es-MX", {
                      timeZone: f.timezone,
                    })}
                  </p>
                ) : (
                  <p>Sin plan</p>
                )}
                {!active(sub) &&
                  (options.length ? (
                    <form action={activate}>
                      <input type="hidden" name="family" value={f.id} />
                      <label>
                        Plan y periodo
                        <select name="price" required defaultValue="">
                          <option value="" disabled>
                            Selecciona una tarifa
                          </option>
                          {options}
                        </select>
                      </label>
                      <button>Activar suscripción</button>
                    </form>
                  ) : (
                    <p>Agrega un precio a un plan para poder activarlo.</p>
                  ))}
              </article>
            );
          })}
        </section>
      </div>
    </Panel>
  );
}
