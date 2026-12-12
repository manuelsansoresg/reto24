import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
const email = process.argv[2]?.trim().toLowerCase();
if (!email || !process.env.DATABASE_URL)
  throw Error("Se requiere una cuenta registrada y conexión a MySQL");
const db = new PrismaClient({
  adapter: new PrismaMariaDb(process.env.DATABASE_URL),
});
try {
  const result = await db.adult.updateMany({
    where: { email },
    data: { isAdmin: true },
  });
  if (!result.count) throw Error("Cuenta inexistente");
  console.log("Administración habilitada");
} finally {
  await db.$disconnect();
}
