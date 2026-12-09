// Who an account belongs to. Discord accounts are keyed by the Discord user id (the bot shares these
// rows); Google accounts, which have no Discord, by "google-" and Google's account id, so the two can
// never collide and nothing that expects a Discord id ever matches a Google account.

export const GOOGLE_PREFIX = "google-";

export type Provider = "discord" | "google";

export const providerOf = (userId: string): Provider => (userId.startsWith(GOOGLE_PREFIX) ? "google" : "discord");

export const isGoogleId = (userId: string) => providerOf(userId) === "google";

/** A well-formed account id: a Discord snowflake, or "google-" and Google's numeric account id. */
export const isAccountId = (id: string) => /^\d{5,25}$/.test(id) || /^google-\d{5,30}$/.test(id);

/** How staff pages name the account behind an id. */
export const accountLabel = (userId: string) => (isGoogleId(userId) ? "Google account, no Discord" : `Discord id ${userId}`);
