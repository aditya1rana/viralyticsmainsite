import { Counter } from "@/components/ui/Counter";

/** A headline figure like "15M+", "1.5M" or "91.9K" that counts up to exactly what is written. */
export function ViewsCount({ value }: { value: string }) {
  const m = value.match(/^([\d,]+)(?:\.(\d+))?(\D*)$/);
  if (!m) return value;
  const decimals = m[2]?.length ?? 0;
  return <Counter to={Number(m[1].replace(/,/g, "") + (m[2] ?? "")) / 10 ** decimals} decimals={decimals} suffix={m[3]} />;
}
