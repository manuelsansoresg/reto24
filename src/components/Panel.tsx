import { Brand } from "./Brand";
import Link from "next/link";
import { logout } from "@/modules/accounts/actions";
export function Panel({
  title,
  admin,
  children,
}: {
  title: string;
  admin: boolean;
  children: React.ReactNode;
}) {
  return (
    <main>
      <Brand />
      <div className="panel">
        <nav>
          <Link href="/familia">Mi familia</Link>
          {admin && (
            <>
              <Link href="/admin">Administración</Link>
              <Link href="/admin/usuarios">Usuarios</Link>
            </>
          )}
          <form action={logout}>
            <button>Salir</button>
          </form>
        </nav>
        <h1>{title}</h1>
        {children}
      </div>
    </main>
  );
}
