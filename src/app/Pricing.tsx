import { db } from "@/lib/db";
import { money, labels, cycles, moduleNames } from "@/modules/billing/catalog";
import { periods } from "@/modules/billing/terms";
import Link from "next/link";
export default async function Pricing({ signed }: { signed: boolean }) {
  const prices = await db().price.findMany({
    where: { enabled: true, currency: "MXN" },
    include: { plan: true },
    orderBy: { plan: { name: "asc" } },
  });
  return (
    <div id="planes" className="pricing">
      <div className="tag">PLANES Y SUSCRIPCIONES</div>
      <h2>Elige el ritmo de tu familia</h2>
      <div className="offers">
        {prices
          .sort((a, b) =>
            a.planId === b.planId
              ? cycles.indexOf(a.period) - cycles.indexOf(b.period)
              : a.plan.name.localeCompare(b.plan.name),
          )
          .map((p) => (
            <article key={p.id}>
              <div>
                <span className="term">{labels[p.period]}</span>
                <h3>{p.plan.name}</h3>
                <p>
                  Hasta {p.plan.maxChildren}{" "}
                  {p.plan.maxChildren === 1 ? "hijo" : "hijos"}
                </p>
                {moduleNames(p.plan.modules as string[])
                  .split(" · ")
                  .map((m) => (
                    <div key={m}>✓ &nbsp;{m}</div>
                  ))}
              </div>
              <div>
                <strong>{money(p.amountMinor)}</strong>
                <p>
                  Por{" "}
                  {periods[p.period] === 1
                    ? "mes"
                    : periods[p.period] + " meses"}
                  {periods[p.period] > 1 && (
                    <>
                      {" "}
                      · Equivale a {money(p.amountMinor / periods[p.period])} al
                      mes
                    </>
                  )}
                </p>
                <Link
                  className="action"
                  href={
                    (signed ? "/familia?" : "/?registro=1&") + "tarifa=" + p.id
                  }
                >
                  Comprar plan →
                </Link>
              </div>
            </article>
          ))}
      </div>
      <p>
        {prices.length
          ? "Activación al confirmar el pago. Renueva cuando termine tu periodo, sin cargos automáticos."
          : "Aún no hay tarifas disponibles. Puedes probar la demo sin registrarte."}
      </p>
    </div>
  );
}
