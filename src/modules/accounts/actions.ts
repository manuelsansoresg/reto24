"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { db } from "@/lib/db";
import { digest } from "@/modules/families/access";
import { hashPassword, verify } from "./password";

export async function enter(form: FormData) {
  const register = form.get("mode") === "registro";
  const price = form.get("tarifa");
  const suffix =
    typeof price === "string" && price
      ? "tarifa=" + encodeURIComponent(price)
      : "";
  const fail =
    (register ? "/?registro=1&error=1" : "/?error=1") +
    (suffix ? "&" + suffix : "");
  const input = z
    .object({
      email: z.string().trim().toLowerCase().pipe(z.email().max(191)),
      password: z.string().min(12).max(128),
      family: register ? z.string().trim().min(1).max(60) : z.null(),
    })
    .safeParse({
      email: form.get("email"),
      password: form.get("password"),
      family: form.get("family"),
    });
  if (!input.success || !process.env.DATABASE_URL) redirect(fail);
  const { email, password, family } = input.data;
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + 86400000 * 7);
  const session = { tokenHash: digest(token), expiresAt };
  try {
    if (family) {
      await db().adult.create({
        data: {
          email,
          passwordHash: await hashPassword(password),
          memberships: {
            create: { role: "OWNER", family: { create: { name: family } } },
          },
          sessions: { create: session },
        },
      });
    } else {
      const adult = await db().adult.findUnique({
        where: { email, disabledAt: null },
      });
      if (!adult || !(await verify(password, adult.passwordHash)))
        throw Error();
      await db().adult.update({
        where: {
          id: adult.id,
          disabledAt: null,
          passwordHash: adult.passwordHash,
          email,
        },
        data: { sessions: { create: session } },
        select: { id: true },
      });
    }
  } catch {
    redirect(fail);
  }
  (await cookies()).set("reto_session", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    expires: expiresAt,
    path: "/",
  });
  redirect(suffix ? "/familia?" + suffix : "/familia");
}
export async function logout() {
  const jar = await cookies();
  const token = jar.get("reto_session")?.value;
  if (token)
    await db().session.deleteMany({ where: { tokenHash: digest(token) } });
  jar.delete("reto_session");
  redirect("/");
}
