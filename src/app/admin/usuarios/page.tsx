import "../admin.css";
import "./users.css";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Panel } from "@/components/Panel";
import { db } from "@/lib/db";
import { currentAdult } from "@/modules/families/access";
import {
  createUser,
  editUser,
  changeUserStatus,
} from "@/modules/accounts/admin-actions";

const messages = new Map([
  ["creado", "Cuenta creada."],
  ["editado", "Cambios guardados."],
  ["baja", "Cuenta dada de baja. Sus sesiones se cerraron."],
  ["restaurado", "Cuenta reactivada. La persona ya puede iniciar sesión."],
  [
    "duplicado",
    "Ya existe una cuenta con ese correo, incluso si está dada de baja.",
  ],
  [
    "familia",
    "Indica el nombre de la familia para crear una cuenta de titular.",
  ],
  [
    "datos",
    "Revisa el correo, el nivel de acceso y la longitud de la contraseña.",
  ],
  [
    "propia",
    "Tu cuenta no puede perder el acceso administrativo desde tu propia sesión.",
  ],
  ["error", "No pudimos guardar el cambio. Inténtalo de nuevo."],
]);

function AccessLevel({ isAdmin = false, own = false }) {
  return (
    <label>
      Nivel de acceso
      <select name="level" defaultValue={isAdmin ? "admin" : "adult"}>
        {!own && <option value="adult">Cuenta familiar</option>}
        <option value="admin">Administrador general</option>
      </select>
    </label>
  );
}

export default async function Users({
  searchParams,
}: {
  searchParams: Promise<{
    resultado?: string;
    buscar?: string;
    pagina?: string;
  }>;
}) {
  const actor = await currentAdult();
  if (!actor?.isAdmin) redirect("/familia");
  const { resultado, buscar, pagina } = await searchParams;
  const search = typeof buscar === "string" ? buscar.trim().slice(0, 191) : "";
  const requestedPage = Number(pagina);
  const page =
    Number.isSafeInteger(requestedPage) &&
    requestedPage > 0 &&
    requestedPage <= 100000
      ? requestedPage
      : 1;
  const perPage = 20;
  const users = await db().adult.findMany({
    where: search ? { email: { contains: search } } : undefined,
    select: {
      id: true,
      email: true,
      isAdmin: true,
      disabledAt: true,
      memberships: {
        select: { role: true, family: { select: { id: true, name: true } } },
      },
    },
    orderBy: { email: "asc" },
    skip: (page - 1) * perPage,
    take: perPage + 1,
  });
  const pageLink = (number: number) =>
    "/admin/usuarios?" +
    new URLSearchParams({ buscar: search, pagina: String(number) });

  return (
    <Panel title="Usuarios" admin>
      {resultado && messages.has(resultado) && (
        <p role="status">{messages.get(resultado)}</p>
      )}
      <div className="desk users-desk">
        <section>
          <h2>Crear cuenta</h2>
          <form action={createUser}>
            <label>
              Correo electrónico
              <input
                name="email"
                type="email"
                required
                maxLength={191}
                autoComplete="off"
              />
            </label>
            <label>
              Contraseña inicial
              <input
                name="password"
                type="password"
                required
                minLength={12}
                maxLength={128}
                autoComplete="new-password"
              />
            </label>
            <AccessLevel />
            <label>
              Nombre de la familia
              <input name="family" maxLength={60} />
            </label>
            <p>
              Se requiere para una cuenta familiar. El usuario se crea como
              titular de la nueva familia.
            </p>
            <button>Crear usuario</button>
          </form>
        </section>
        <section>
          <h2>Cuentas registradas</h2>
          <form action="/admin/usuarios" className="users-search">
            <label>
              Buscar por correo
              <input
                type="search"
                name="buscar"
                defaultValue={search}
                maxLength={191}
              />
            </label>
            <button>Buscar</button>
          </form>
          {!users.length && <p>No hay cuentas para mostrar.</p>}
          {users.slice(0, perPage).map((user) => {
            const own = user.id === actor.id;
            return (
              <article key={user.id}>
                <h3>
                  {user.email}
                  {own && " (tú)"}
                </h3>
                <small>
                  {user.isAdmin ? "Administrador general" : "Cuenta familiar"} ·{" "}
                  {user.disabledAt ? "De baja" : "Activa"}
                </small>
                {user.memberships.length > 0 && (
                  <p>
                    {user.memberships.map(({ role, family }) => (
                      <span className="user-membership" key={family.id}>
                        {family.name} · {role === "OWNER" ? "Titular" : "Tutor"}
                      </span>
                    ))}
                  </p>
                )}
                <details>
                  <summary>Editar cuenta</summary>
                  <form action={editUser}>
                    <input type="hidden" name="id" value={user.id} />
                    <label>
                      Correo electrónico
                      <input
                        name="email"
                        type="email"
                        required
                        maxLength={191}
                        defaultValue={user.email}
                      />
                    </label>
                    <AccessLevel isAdmin={user.isAdmin} own={own} />
                    <label>
                      Nueva contraseña <small>(opcional)</small>
                      <input
                        name="password"
                        type="password"
                        minLength={12}
                        maxLength={128}
                        autoComplete="new-password"
                      />
                    </label>
                    <button>Guardar cambios</button>
                  </form>
                </details>
                {!own && (
                  <details>
                    <summary>
                      {user.disabledAt ? "Reactivar cuenta" : "Dar de baja"}
                    </summary>
                    <p>
                      {user.disabledAt
                        ? "La persona podrá volver a iniciar sesión."
                        : "Se cerrarán sus sesiones y conservará su historial y sus vínculos familiares."}
                    </p>
                    <form action={changeUserStatus}>
                      <input type="hidden" name="id" value={user.id} />
                      <button
                        name="status"
                        value={user.disabledAt ? "restore" : "disable"}
                      >
                        {user.disabledAt
                          ? "Confirmar reactivación"
                          : "Confirmar baja"}
                      </button>
                    </form>
                  </details>
                )}
              </article>
            );
          })}
          {(page > 1 || users.length > perPage) && (
            <div className="users-pagination">
              {page > 1 && <Link href={pageLink(page - 1)}>← Anterior</Link>}
              {users.length > perPage && (
                <Link href={pageLink(page + 1)}>Siguiente →</Link>
              )}
            </div>
          )}
        </section>
      </div>
    </Panel>
  );
}
