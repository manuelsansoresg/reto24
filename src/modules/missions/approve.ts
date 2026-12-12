import "server-only";
import { db } from "@/lib/db";
import { currentAdult } from "@/modules/families/access";
export async function approve(familyId: string, activityId: string) {
  const adult = await currentAdult();
  if (!adult) throw Error("Acceso denegado");
  return db().$transaction(async (tx) => {
    const member = await tx.membership.findUnique({
      where: { familyId_adultId: { familyId, adultId: adult.id } },
    });
    if (!member) throw Error("Acceso denegado");
    const result = await tx.activity.updateMany({
      where: { familyId, id: activityId, state: "SUBMITTED" },
      data: { state: "APPROVED" },
    });
    if (!result.count) return false;
    const { xp, coins } = await tx.activity.findUniqueOrThrow({
      where: { familyId_id: { familyId, id: activityId } },
    });
    await tx.credit.create({
      data: { familyId, activityId, approvedBy: adult.id, xp, coins },
    });
    return true;
  });
}
