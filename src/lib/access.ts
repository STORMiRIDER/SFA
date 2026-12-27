import { auth } from "@/auth";

export function canAccessLevel(userLevel: number, requiredLevel: number) {
  return Number.isInteger(userLevel) && Number.isInteger(requiredLevel) && userLevel >= requiredLevel && userLevel >= 1 && userLevel <= 10;
}

export async function requireAccess(minimumLevel: number) {
  const session = await auth();
  if (!session?.user) throw new Error("UNAUTHENTICATED");
  if (!canAccessLevel(session.user.accessLevel, minimumLevel)) throw new Error("FORBIDDEN");
  return session.user;
}
