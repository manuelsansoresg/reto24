import "server-only";
import { PrismaClient } from "@prisma/client";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
const cache = globalThis as typeof globalThis & { retoDb?: PrismaClient };
export function db() {
  const url = process.env.DATABASE_URL;
  if (!url) throw Error("Falta configurar DATABASE_URL");
  return (cache.retoDb ??= new PrismaClient({
    adapter: new PrismaMariaDb(url),
  }));
}
