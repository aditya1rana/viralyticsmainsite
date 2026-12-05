import "server-only";

const read = (key: string) => String(process.env[key] ?? "").trim();

/** The Discord server whose campaigns, members and accounts the site works with (same as the bot). */
export const guildId = () => read("DISCORD_GUILD_ID") || "1520755756800933938";

/**
 * The one Discord account with admin access (Aditya). Pinned in code on purpose: no environment
 * setting, database row or request can add another admin. Changing it takes a deploy.
 */
const ADMIN_DISCORD_ID = "553199687407239228";

export const isAdminId = (userId: string | null | undefined) => userId === ADMIN_DISCORD_ID;

export const discordOAuth = () => ({
  clientId: read("DISCORD_CLIENT_ID"),
  clientSecret: read("DISCORD_CLIENT_SECRET"),
});

export const isDevLogin = () => process.env.NODE_ENV === "development" && read("DEV_LOGIN") === "1";
