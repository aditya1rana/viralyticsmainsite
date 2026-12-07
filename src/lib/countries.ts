const regions = new Intl.DisplayNames(["en"], { type: "region" });

/** "IN" -> "India". Unknown or missing codes read "Unknown". */
export function countryName(code: string | null | undefined) {
  if (!code || code === "Unknown") return "Unknown";
  try {
    return regions.of(code) ?? code;
  } catch {
    return code;
  }
}
