// Fills a LOCAL database with made-up campaigns, clippers and clips for previewing the site.
// Refuses to run against anything but localhost. Usage: node --env-file=.env.local scripts/seed-preview.mjs
import { PrismaClient } from "@prisma/client";

const url = process.env.DATABASE_URL ?? "";
if (!/@(localhost|127\.0\.0\.1)[:/]/.test(url)) {
  console.error("Refusing to seed: DATABASE_URL is not a localhost database.");
  process.exit(1);
}

const db = new PrismaClient();
const GUILD = process.env.DISCORD_GUILD_ID || "1520755756800933938";
let seed = 7;
const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const pick = (a) => a[Math.floor(rand() * a.length)];
const id = (n) => String(100000000000000000n + BigInt(n));
const code = () => Array.from({ length: 10 }, () => pick("abcdefghijkmnopqrstuvwxyz23456789")).join("");

const names = ["Mika", "jaylen.edits", "Sora", "clipdaddy", "Priya K", "Theo", "nightowl", "Rafa", "Ines", "kenji_cuts", "Ava", "Dmitri", "lucas.mp4", "Zara", "Omar", "bree", "Hugo", "Lena", "Kofi", "Yuki", "marco", "Tess", "Ravi", "Noor", "Elio", "Saanvi", "Jonah", "Mila", "Arjun", "Wren", "Bao", "Ines R", "Felix", "Amara", "Leo", "Nia", "Caleb", "Ivy", "Mateo", "June"];

await db.$transaction([
  db.payout.deleteMany(), db.campaignApplicationAccount.deleteMany(), db.campaignApplication.deleteMany(),
  db.submission.deleteMany(), db.socialAccount.deleteMany(), db.campaign.deleteMany(), db.member.deleteMany(),
  db.user.deleteMany(), db.guild.deleteMany(),
]);
await db.guild.create({ data: { id: GUILD, name: "Viralytics", ownerId: id(1) } });

const users = names.map((n, i) => ({ id: id(i + 1), username: n.toLowerCase().replace(/[^a-z0-9._]/g, ""), globalName: n, accountCreatedAt: new Date(2021, i % 12, 3) }));
users[0].globalName = "Aditya (admin)";
users[1].globalName = "Test clipper";
await db.user.createMany({ data: users });
await db.member.createMany({ data: users.map((u, i) => ({ guildId: GUILD, userId: u.id, createdAt: new Date(Date.now() - (i + 2) * 86400000 * 3) })) });

const day = 86400000;
const campaigns = [
  { name: "Northside Podcast: best moments", brandName: "Northside Podcast", status: "ACTIVE", platforms: ["TIKTOK", "INSTAGRAM_REELS", "YOUTUBE_SHORTS"], contractValue: "6000", cpmRate: "1.50", viewsGoal: 4000000n, description: "Cut the sharpest 20 to 45 second moments from the weekly Northside episodes. Hooks in the first two seconds, burned-in captions.", hashtags: ["#northside", "#podcastclips"], requireAccounts: true, endsAt: new Date(Date.now() + 18 * day) },
  { name: "Lumen Energy launch", brandName: "Lumen", status: "ACTIVE", platforms: ["TIKTOK", "INSTAGRAM_REELS"], contractValue: "3500", cpmRate: "2.00", description: "Repost the four approved launch edits as they are. Use the caption from the brief and tag the brand.", hashtags: ["#lumen", "#ad"], minViewsPerVideo: 1000, endsAt: new Date(Date.now() + 9 * day) },
  { name: "Afterhours stream highlights", brandName: "Afterhours", status: "ACTIVE", platforms: ["YOUTUBE_SHORTS", "TIKTOK"], contractValue: "2400", cpmRate: "1.00", description: "Clip funny and clutch moments from the Afterhours streams. Gaming and streamer pages do best here.", hashtags: ["#afterhours"], requireAccounts: true, applicationMode: "MANUAL", allowedNiches: ["GAMING", "STREAMERS"], endsAt: new Date(Date.now() + 26 * day) },
  { name: "Kairo fitness app", brandName: "Kairo", status: "ACTIVE", platforms: ["INSTAGRAM_REELS"], contractValue: "1800", cpmRate: "2.50", description: "Short transformation and workout clips with the Kairo app on screen.", hashtags: ["#kairo"], minAccountFollowers: 1000, requireAccounts: true },
  { name: "Pocket Chef recipes", brandName: "Pocket Chef", status: "PAUSED", platforms: ["TIKTOK", "INSTAGRAM_REELS"], contractValue: "1200", cpmRate: "1.20", description: "Fast recipe clips from the Pocket Chef library." },
  { name: "Summer tour recap", brandName: "Halcyon", status: "CLOSED", platforms: ["TIKTOK", "YOUTUBE_SHORTS"], contractValue: "5000", cpmRate: "1.00", description: "Concert moments from the summer tour.", closedAt: new Date(Date.now() - 12 * day) },
  { name: "Draft: winter drop", brandName: "Halcyon", status: "DRAFT", platforms: ["TIKTOK"], cpmRate: "1.00" },
];
const made = [];
for (const [i, c] of campaigns.entries()) {
  made.push(await db.campaign.create({ data: { ...c, guildId: GUILD, createdBy: id(1), createdAt: new Date(Date.now() - (i + 3) * 4 * day), instructions: c.description ? "Post on your own page, keep the clip under 60 seconds, then submit the link here within 24 hours." : null, rules: c.description ? "No bought views or engagement pods.\nOne clip per moment.\nDon't change approved edits." : null } }));
}

const platforms = ["TIKTOK", "INSTAGRAM_REELS", "YOUTUBE_SHORTS"];
const accounts = [];
for (const [i, u] of users.entries()) {
  const n = i < 2 ? 2 : 1 + Math.floor(rand() * 2);
  for (let k = 0; k < n; k++) {
    const platform = platforms[(i + k) % 3];
    const verified = !(i === 1 && k === 1) && rand() > 0.1;
    accounts.push(await db.socialAccount.create({
      data: {
        guildId: GUILD, userId: u.id, platform, handle: `${u.username || "clipper"}${k ? ".clips" : ""}`.slice(0, 24),
        profileUrl: "https://example.com", status: verified ? "VERIFIED" : "PENDING", verificationCode: "VRL-7K2QX9",
        codeExpiresAt: verified ? null : new Date(Date.now() + 40 * 3600000), verifiedAt: verified ? new Date(Date.now() - rand() * 30 * day) : null,
        followers: verified ? Math.floor(800 + rand() * 120000) : null, niche: pick(["GAMING", "PODCASTS", "MEMES", "STREAMERS", "FITNESS"]), audience: pick(["TIER1", "US", "GLOBAL"]),
      },
    }));
  }
}

for (const c of made.filter((c) => c.requireAccounts)) {
  for (const u of users.slice(0, 26)) {
    const mine = accounts.filter((a) => a.userId === u.id && a.status === "VERIFIED" && c.platforms.includes(a.platform));
    if (!mine.length || rand() < 0.3) continue;
    const status = c.applicationMode === "MANUAL" && rand() < 0.35 ? "PENDING" : "APPROVED";
    const app = await db.campaignApplication.create({ data: { guildId: GUILD, campaignId: c.id, userId: u.id, status } });
    for (const a of mine) await db.campaignApplicationAccount.create({ data: { applicationId: app.id, accountId: a.id, status } });
  }
}

let n = 0;
for (const c of made.filter((c) => c.status !== "DRAFT")) {
  const count = c.status === "CLOSED" ? 60 : 30 + Math.floor(rand() * 50);
  for (let k = 0; k < count; k++) {
    const u = users[Math.floor(Math.pow(rand(), 1.6) * users.length)];
    const platform = pick(c.platforms);
    const r = rand();
    const status = c.status === "CLOSED" ? "APPROVED" : r < 0.62 ? "APPROVED" : r < 0.86 ? "PENDING" : r < 0.97 ? "REJECTED" : "FLAGGED";
    const views = status === "APPROVED" ? Math.floor(Math.pow(rand(), 3.2) * 140000 + 300) : Math.floor(rand() * 20000);
    const created = new Date(Date.now() - rand() * 20 * day);
    const vid = code();
    const url = platform === "TIKTOK" ? `https://www.tiktok.com/@${u.username}/video/7${Math.floor(rand() * 1e17)}` : platform === "YOUTUBE_SHORTS" ? `https://www.youtube.com/shorts/${vid}` : `https://www.instagram.com/reel/${vid}`;
    n++;
    await db.submission.create({
      data: {
        shortId: code(), guildId: GUILD, userId: u.id, campaignId: c.id, platform, originalUrl: url, normalizedUrl: url + "#" + n,
        viewsCount: views, likesCount: Math.floor(views * (0.03 + rand() * 0.08)), status, createdAt: created,
        reviewedAt: status === "PENDING" ? null : new Date(created.getTime() + rand() * 2 * day), reviewedBy: status === "PENDING" ? null : id(1),
        creatorHandle: u.username, reviewNote: status === "REJECTED" ? "Clip doesn't follow the brief: caption missing." : null,
      },
    });
  }
}

for (const u of users.slice(0, 14)) {
  await db.payout.create({ data: { guildId: GUILD, userId: u.id, campaignId: made[5].id, amount: (40 + rand() * 400).toFixed(2), status: pick(["COMPLETED", "COMPLETED", "PENDING", "PROCESSING"]), paymentMethod: pick(["PayPal", "Wise", "USDT"]), processedBy: id(1) } });
}

console.log(`Seeded ${users.length} clippers, ${made.length} campaigns, ${n} clips, ${accounts.length} accounts.`);
await db.$disconnect();
