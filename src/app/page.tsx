export const dynamic = "force-dynamic";
import { Brand } from "@/components/Brand";
import Landing from "./Landing";
import { enter } from "@/modules/accounts/actions";
import Link from "next/link";
export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{
    registro?: string;
    error?: string;
    acceso?: string;
    tarifa?: string;
    actualizada?: string;
  }>;
}) {
  const { registro, error, acceso, tarifa, actualizada } = await searchParams;
  if (!registro && !error && !acceso) return <Landing />;
  const ready = !!process.env.DATABASE_URL;
  return (
    <main>
      <Brand />
      <h1>{registro ? "Crea tu familia" : "Acceso para padres"}</h1>
      {actualizada === "1" && (
        <p role="status">
          Tu cuenta se actualizó. Ingresa con tus nuevos datos.
        </p>
      )}
      <form action={enter}>
        <input type="hidden" name="tarifa" value={tarifa ?? ""} />
        {registro && (
          <label>
            Nombre de la familia
            <input name="family" required maxLength={60} />
          </label>
        )}
        <label>
          Correo electrónico
          <input type="email" name="email" autoComplete="email" required />
        </label>
        <label>
          Contraseña {registro && " · 12 caracteres como mínimo"}
          <input
            type="password"
            name="password"
            minLength={12}
            maxLength={128}
            required
            autoComplete={registro ? "new-password" : "current-password"}
          />
        </label>
        {!ready ? (
          <p role="status">El acceso aún no está disponible.</p>
        ) : (
          error && (
            <p role="alert">
              No pudimos completar la solicitud. Revisa tus datos e intenta de
              nuevo.
            </p>
          )
        )}
        <button
          disabled={!ready}
          name="mode"
          value={registro ? "registro" : "login"}
        >
          {registro ? "Registrar familia" : "Entrar"}
        </button>
      </form>
      <Link
        href={
          (registro ? "/?acceso=1" : "/?registro=1") +
          (tarifa ? "&tarifa=" + encodeURIComponent(tarifa) : "")
        }
      >
        {registro ? "Ya tengo cuenta" : "Crear una cuenta familiar"}
      </Link>
    </main>
  );
}
