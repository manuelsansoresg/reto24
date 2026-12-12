"use server";

import { Prisma } from "@prisma/client";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAdmin } from "@/modules/families/access";
import { hashPassword } from "./password";

const email = z.string().trim().toLowerCase().pipe(z.email().max(191));
const password = z.string().min(12).max(128);
const id = z.string().min(1).max(191);
const level = z.enum(["adult", "admin"]);

function finish(message: string): never {
  redirect("/admin/usuarios?resultado=" + message);
}

function failure(error: unknown): never {
  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  ) {
    finish("duplicado");
  }
  finish("error");
}

async function asAdmin<T>(
  actorId: string,
  run: (tx: Prisma.TransactionClient) => Promise<T>,
) {
  return db().$transaction(
    async (tx) => {
      await tx.adult.findUniqueOrThrow({
        where: { id: actorId, isAdmin: true, disabledAt: null },
        select: { id: true },
      });
      return run(tx);
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
  );
}

export async function createUser(form: FormData) {
  const actor = await requireAdmin();
  const input = z
    .object({
      email,
      password,
      level,
      family: z.string().trim().max(60),
    })
    .safeParse(Object.fromEntries(form));
  if (!input.success) finish("datos");
  const data = input.data;
  if (data.level === "adult" && !data.family) finish("familia");
  try {
    const passwordHash = await hashPassword(data.password);
    await asAdmin(actor.id, (tx) =>
      tx.adult.create({
        data: {
          email: data.email,
          passwordHash,
          isAdmin: data.level === "admin",
          ...(data.family && {
            memberships: {
              create: {
                role: "OWNER",
                family: { create: { name: data.family } },
              },
            },
          }),
        },
        select: { id: true },
      }),
    );
  } catch (error) {
    failure(error);
  }
  finish("creado");
}

export async function editUser(form: FormData) {
  const actor = await requireAdmin();
  const input = z
    .object({ id, email, level, password: z.union([z.literal(""), password]) })
    .safeParse(Object.fromEntries(form));
  if (!input.success) finish("datos");
  const data = input.data;
  if (data.id === actor.id && data.level !== "admin") finish("propia");
  let reauthenticate = false;
  try {
    const passwordHash = data.password
      ? await hashPassword(data.password)
      : undefined;
    reauthenticate = await asAdmin(actor.id, async (tx) => {
      const current = await tx.adult.findUniqueOrThrow({
        where: { id: data.id },
        select: { email: true, isAdmin: true },
      });
      const isAdmin = data.level === "admin";
      const revoke =
        !!passwordHash ||
        current.email !== data.email ||
        current.isAdmin !== isAdmin;
      if (!revoke) return false;
      await tx.adult.update({
        where: { id: data.id },
        data: {
          email: data.email,
          isAdmin,
          passwordHash,
          sessions: { deleteMany: {} },
        },
        select: { id: true },
      });
      return data.id === actor.id;
    });
  } catch (error) {
    failure(error);
  }
  if (reauthenticate) redirect("/?acceso=1&actualizada=1");
  finish("editado");
}

export async function changeUserStatus(form: FormData) {
  const actor = await requireAdmin();
  const input = z
    .object({ id, status: z.enum(["disable", "restore"]) })
    .safeParse(Object.fromEntries(form));
  if (!input.success) finish("datos");
  const { id: target, status } = input.data;
  if (target === actor.id) finish("propia");
  try {
    await asAdmin(actor.id, (tx) =>
      tx.adult.update({
        where: { id: target },
        data:
          status === "disable"
            ? { disabledAt: new Date(), sessions: { deleteMany: {} } }
            : { disabledAt: null },
        select: { id: true },
      }),
    );
  } catch (error) {
    failure(error);
  }
  finish(status === "disable" ? "baja" : "restaurado");
}
