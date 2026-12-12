import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
function derive(password: string, salt: string) {
  return new Promise<Buffer>((resolve, reject) =>
    scrypt(
      password,
      salt,
      64,
      { N: 131072, r: 8, p: 1, maxmem: 160 * 1024 * 1024 },
      (e, key) => (e ? reject(e) : resolve(key)),
    ),
  );
}
export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  return ["s1", salt, (await derive(password, salt)).toString("hex")].join(":");
}
export async function verify(password: string, hash: string) {
  if (!/^s1:[a-f0-9]{32}:[a-f0-9]{128}$/.test(hash)) return false;
  const [, salt, key] = hash.split(":");
  return timingSafeEqual(await derive(password, salt), Buffer.from(key, "hex"));
}
