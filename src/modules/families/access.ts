import "server-only";
import { cookies } from "next/headers";
import { createHash } from "node:crypto";
import { db } from "@/lib/db";
export function digest(token: string) {
  return createHash("sha256").update(token).digest("hex");
}
export async function currentAdult() {
  const token = (await cookies()).get("reto_session")?.value;
  if (!token) return null;
  const session = await db().session.findFirst({
    where: {
      tokenHash: digest(token),
      expiresAt: { gt: new Date() },
      adult: { disabledAt: null },
    },
    select: {
      adult: {
        select: {
          id: true,
          email: true,
          isAdmin: true,
          memberships: {
            select: {
              familyId: true,
              role: true,
              family: { select: { name: true } },
            },
          },
        },
      },
    },
  });
  return session?.adult ?? null;
}

export async function requireAdmin() {
  const adult = await currentAdult();
  if (!adult?.isAdmin) throw Error("Acceso denegado");
  return adult;
}
