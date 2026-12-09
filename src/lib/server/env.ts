import "server-only";

const read = (key: string) => String(process.env[key] ?? "").trim();

/** The Discord server whose campaigns, members and accounts the site works with (same as the bot). */
export const guildId = () => read("DISCORD_GUILD_ID") || "1520755756800933938";

/**
 * The Discord accounts with admin access. Pinned in code on purpose: no environment setting,
 * database row or request can add an admin. To allow someone, add their Discord user id here and
 * deploy; to remove them, delete the line and deploy.
 */
const ADMIN_DISCORD_IDS: ReadonlySet<string> = new Set([
  "553199687407239228", // Aditya
  "1270242056081772587", // Parampreet
]);

export const isAdminId = (userId: string | null | undefined) => typeof userId === "string" && ADMIN_DISCORD_IDS.has(userId);

/** Every admin's Discord id, for notifications. */
export const adminIds = () => ADMIN_DISCORD_IDS;

export const discordOAuth = () => ({
  clientId: read("DISCORD_CLIENT_ID"),
  clientSecret: read("DISCORD_CLIENT_SECRET"),
});

/** Google sign-in, for clippers without Discord. Unset means the Google button is hidden. */
export const googleOAuth = () => ({
  clientId: read("GOOGLE_CLIENT_ID"),
  clientSecret: read("GOOGLE_CLIENT_SECRET"),
});

export const isDevLogin = () => process.env.NODE_ENV === "development" && read("DEV_LOGIN") === "1";
