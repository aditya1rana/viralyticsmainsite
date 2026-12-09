import { type NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/server/db";
import { discordOAuth, guildId } from "@/lib/server/env";
import { safeNext, startSession } from "@/lib/server/session";
import { redirectUri } from "@/lib/server/oauth";
import { reportError } from "@/lib/server/notify";

type DiscordUser = { id: string; username: string; global_name: string | null; avatar: string | null };

const fail = (req: NextRequest, code: string) => NextResponse.redirect(new URL(`/login?error=${code}`, req.url));

/** Discord ids encode their creation time. */
const snowflakeDate = (id: string) => new Date(Number((BigInt(id) >> BigInt(22)) + BigInt(1420070400000)));

/** Sign-in broke on Discord's side or ours: the member gets the plain message, the admins get why. */
async function broke(req: NextRequest, code: string, why: string, res?: Response) {
  const body = res ? ` (HTTP ${res.status}: ${(await res.text().catch(() => "")).slice(0, 200)})` : "";
  await reportError("Signing in with Discord", new Error(`${why}${body}`), null);
  return fail(req, code);
}

export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams;
  let saved: { state?: string; next?: string } = {};
  try {
    saved = JSON.parse(req.cookies.get("vx_oauth")?.value ?? "{}");
  } catch {
    /* treated as a missing state below */
  }
  if (params.get("error")) return fail(req, "denied");
  const code = params.get("code");
  if (!code || !saved.state || params.get("state") !== saved.state) return fail(req, "state");

  const { clientId, clientSecret } = discordOAuth();
  const tokenRes = await fetch("https://discord.com/api/oauth2/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: "authorization_code",
      code,
      redirect_uri: redirectUri(req),
    }),
    cache: "no-store",
  });
  if (!tokenRes.ok) return broke(req, "token", "Discord refused the sign-in code", tokenRes);
  const { access_token: accessToken } = (await tokenRes.json()) as { access_token?: string };
  if (!accessToken) return broke(req, "token", "Discord sent no access token");

  const auth = { headers: { Authorization: `Bearer ${accessToken}` }, cache: "no-store" as const };
  const [meRes, memberRes] = await Promise.all([
    fetch("https://discord.com/api/users/@me", auth),
    fetch(`https://discord.com/api/users/@me/guilds/${guildId()}/member`, auth),
  ]);
  if (!meRes.ok) return broke(req, "profile", "Couldn't read the Discord profile", meRes);
  const me = (await meRes.json()) as DiscordUser;
  if (!/^\d{5,25}$/.test(me.id)) return broke(req, "profile", `Discord sent a user id we don't recognise: ${String(me.id).slice(0, 40)}`);

  const avatarUrl = me.avatar ? `https://cdn.discordapp.com/avatars/${me.id}/${me.avatar}.png?size=128` : null;
  await db.user.upsert({
    where: { id: me.id },
    update: { username: me.username, globalName: me.global_name, avatarUrl },
    create: { id: me.id, username: me.username, globalName: me.global_name, avatarUrl, accountCreatedAt: snowflakeDate(me.id) },
  });

  // Discord confirmed they're in the server: make sure the bot's Member row exists, as the bot
  // itself would on join. Existing rows are left alone; the bot keeps owning their state.
  if (memberRes.ok) {
    await db.member.upsert({
      where: { guildId_userId: { guildId: guildId(), userId: me.id } },
      update: {},
      create: { guildId: guildId(), userId: me.id },
    });
  }

  await startSession(me.id, req.headers);
  const res = NextResponse.redirect(new URL(safeNext(saved.next), req.url));
  res.cookies.delete({ name: "vx_oauth", path: "/api/auth" });
  return res;
}
