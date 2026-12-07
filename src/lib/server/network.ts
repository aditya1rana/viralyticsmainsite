import "server-only";
import { Resolver } from "node:dns/promises";
import { isIP } from "node:net";

/**
 * Who runs a visitor's connection: a company on an office network ("Google LLC") or an internet
 * provider at home or on mobile ("Reliance Jio Infocomm Limited"). Looked up by DNS from Team Cymru's
 * free IP-to-ASN service; only the network's name is kept, never the IP.
 */

const resolver = new Resolver({ timeout: 1500, tries: 1 });
// Network names by AS number, for this server instance. Bounded: cleared when it grows large.
const names = new Map<string, string | null>();

const PRIVATE_V4 = [/^10\./, /^127\./, /^169\.254\./, /^192\.168\./, /^172\.(1[6-9]|2\d|3[01])\./, /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./, /^0\./];

/** The 32 hex digits of an IPv6 address, or null when it can't be read. */
function nibbles(ip: string) {
  const [head, tail, extra] = ip.split("::");
  if (extra !== undefined) return null;
  const h = head ? head.split(":") : [];
  const t = tail ? tail.split(":") : [];
  const groups = tail === undefined ? h : [...h, ...Array<string>(8 - h.length - t.length).fill("0"), ...t];
  if (groups.length !== 8 || groups.some((g) => !/^[0-9a-f]{1,4}$/i.test(g))) return null;
  return groups.map((g) => g.padStart(4, "0")).join("").toLowerCase();
}

/** The DNS name that answers which network announces this IP, or null for private and unreadable addresses. */
function originQuery(ip: string): string | null {
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(ip)?.[1];
  const v4 = mapped ?? (isIP(ip) === 4 ? ip : null);
  if (v4) return PRIVATE_V4.some((re) => re.test(v4)) ? null : `${v4.split(".").reverse().join(".")}.origin.asn.cymru.com`;
  if (isIP(ip) !== 6) return null;
  const hex = nibbles(ip);
  if (!hex || /^(fc|fd|fe[89ab])/.test(hex) || /^0{31}1$/.test(hex)) return null;
  return `${hex.split("").reverse().join(".")}.origin6.asn.cymru.com`;
}

const txt = async (name: string) => (await resolver.resolveTxt(name)).map((parts) => parts.join(""))[0] ?? "";

/** "GOOGLE - Google LLC, US" → "Google LLC"; "RELIANCEJIO-IN Reliance Jio Infocomm Limited, IN" → the same, less the country. */
function readName(record: string) {
  const owner = record.split("|")[4]?.trim() ?? "";
  const named = owner.includes(" - ") ? owner.slice(owner.indexOf(" - ") + 3) : owner;
  return named.replace(/,\s*[A-Z]{2}$/, "").trim().slice(0, 120) || null;
}

/** The name of the network an IP belongs to, or null when it isn't known. Never throws. */
export async function networkOf(ip: string): Promise<string | null> {
  const query = originQuery(ip.trim());
  if (!query) return null;
  try {
    const asn = (await txt(query)).split("|")[0]?.trim().split(/\s+/)[0];
    if (!asn || !/^\d+$/.test(asn)) return null;
    if (names.has(asn)) return names.get(asn) ?? null;
    const name = readName(await txt(`AS${asn}.asn.cymru.com`));
    if (names.size > 5000) names.clear();
    names.set(asn, name);
    return name;
  } catch {
    return null;
  }
}
