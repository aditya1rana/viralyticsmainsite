import "server-only";
import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { db } from "./db";
import { guildId, isAdminId } from "./env";
import { readSessionUserId } from "./session";

export type Viewer = {
  id: string;
  name: string;
  username: string;
  avatarUrl: string | null;
  isAdmin: boolean;
  /** In the Viralytics Discord (the bot has a current Member row for them). */
  isMember: boolean;
};

/** The signed-in user for this request, or null. Read once per request. */
export const getViewer = cache(async (): Promise<Viewer | null> => {
  const userId = await readSessionUserId();
  if (!userId) return null;
  const [user, member] = await Promise.all([
    db.user.findUnique({ where: { id: userId }, select: { id: true, username: true, globalName: true, avatarUrl: true } }),
    db.member.findUnique({ where: { guildId_userId: { guildId: guildId(), userId } }, select: { hasLeft: true } }),
  ]);
  if (!user) return null;
  return {
    id: user.id,
    name: user.globalName || user.username,
    username: user.username,
    avatarUrl: user.avatarUrl,
    isAdmin: isAdminId(user.id),
    isMember: Boolean(member && !member.hasLeft),
  };
});

export async function requireViewer(next = "/app"): Promise<Viewer> {
  const viewer = await getViewer();
  if (!viewer) redirect(`/login?next=${encodeURIComponent(next)}`);
  return viewer;
}

/**
 * Admin pages and actions answer 404 to everyone else, signed in or not, so the admin area is never
 * advertised (no sign-in redirect either). Every page, the layout and every server action check it.
 */
export async function requireAdmin(): Promise<Viewer> {
  const viewer = await getViewer();
  if (!viewer || !viewer.isAdmin) notFound();
  return viewer;
}
