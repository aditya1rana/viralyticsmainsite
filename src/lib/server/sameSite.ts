import "server-only";

/**
 * Whether a POST came from a page on this address. Browsers send Sec-Fetch-Site or Origin with every
 * cross-site POST, so another site can't make its visitors post here for it.
 */
export function sameSite(req: Request) {
  const site = req.headers.get("sec-fetch-site");
  if (site) return site === "same-origin";
  const origin = req.headers.get("origin");
  if (!origin) return true;
  try {
    return new URL(origin).host === req.headers.get("host");
  } catch {
    return false;
  }
}
