import "server-only";
import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { db } from "./db";
import { guildId } from "./env";
import { readSession } from "./session";
import { loginEnded } from "./logins";
import { adminAccess, adminSignInPath, type AdminAccess } from "./sessionToken";
import { providerOf, type Provider } from "@/lib/identity";

export type Viewer = {
  id: string;
  name: string;
  username: string;
  avatarUrl: string | null;
  /** The admin, signed in with Discord within the admin window. */
  isAdmin: boolean;
  /** "stale" when this is the admin's account but the sign-in is older than the admin window. */
  adminAccess: AdminAccess;
  /** How they signed in. Google accounts have no Discord. */
  provider: Provider;
  /**
   * Can join campaigns and submit clips: Discord accounts while they're in the server, Google
   * accounts always, since they have no Discord to be in.
   */
  canClip: boolean;
};

/** The signed-in user for this request, or null. Read once per request. */
export const getViewer = cache(async (): Promise<Viewer | null> => {
  const session = await readSession();
  if (!session) return null;
  const { userId } = session;
  const access = adminAccess(session);
  const [user, member, ended] = await Promise.all([
    db.user.findUnique({ where: { id: userId }, select: { id: true, username: true, globalName: true, avatarUrl: true } }),
    db.member.findUnique({ where: { guildId_userId: { guildId: guildId(), userId } }, select: { hasLeft: true } }),
    session.loginId ? loginEnded(session.loginId) : false,
  ]);
  if (!user || ended) return null;
  return {
    id: user.id,
    name: user.globalName || user.username,
    username: user.username,
    avatarUrl: user.avatarUrl,
    isAdmin: access === "admin",
    adminAccess: access,
    provider: providerOf(user.id),
    canClip: providerOf(user.id) === "google" || Boolean(member && !member.hasLeft),
  };
});

export async function requireViewer(next = "/app"): Promise<Viewer> {
  const viewer = await getViewer();
  if (!viewer) redirect(`/login?next=${encodeURIComponent(next)}`);
  return viewer;
}

/**
 * Admin pages and actions answer 404 to everyone else, signed in or not, so the admin area is never
 * advertised (no sign-in redirect either). The admin with a sign-in older than the admin window goes
 * back through Discord. Every page, the layout and every server action check it.
 */
export async function requireAdmin(): Promise<Viewer> {
  const viewer = await getViewer();
  if (viewer?.adminAccess === "stale") redirect(adminSignInPath("/admin"));
  if (!viewer || !viewer.isAdmin) notFound();
  return viewer;
}
