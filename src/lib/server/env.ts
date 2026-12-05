import "server-only";

const read = (key: string) => String(process.env[key] ?? "").trim();

/** The Discord server whose campaigns, members and accounts the site works with (same as the bot). */
export const guildId = () => read("DISCORD_GUILD_ID") || "1520755756800933938";

/** Discord user ids allowed into /admin, comma separated. */
export const adminIds = () =>
  new Set(
    read("ADMIN_DISCORD_IDS")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
  );

export const discordOAuth = () => ({
  clientId: read("DISCORD_CLIENT_ID"),
  clientSecret: read("DISCORD_CLIENT_SECRET"),
});

export const isDevLogin = () => process.env.NODE_ENV === "development" && read("DEV_LOGIN") === "1";
