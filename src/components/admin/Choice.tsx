/** A choice that can be on or off among others: a pill that fills when picked. Posts like any checkbox. */
export function Choice({ name, value, on, children }: { name: string; value: string; on?: boolean; children: React.ReactNode }) {
  return (
    <label className="cursor-pointer">
      <input type="checkbox" name={name} value={value} defaultChecked={on} className="peer sr-only" />
      <span className="inline-flex h-10 select-none items-center gap-2 rounded-full border border-line-2 px-4 text-[0.9375rem] text-mute transition-[color,background-color,border-color,transform] duration-200 hover:text-bone active:scale-[0.97] peer-checked:border-signal peer-checked:bg-signal peer-checked:font-medium peer-checked:text-ink peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-signal pointer-coarse:h-11 [&_small]:text-[0.875rem] [&_small]:opacity-70">
        {children}
      </span>
    </label>
  );
}

/** A setting switched on or off, with its words beside it. The whole line is the control. */
export function Switch({ name, on, checked, onChange, className = "", children }: { name: string; on?: boolean; checked?: boolean; onChange?: (on: boolean) => void; className?: string; children: React.ReactNode }) {
  return (
    <label className={`flex min-h-11 w-fit cursor-pointer items-center gap-3 text-bone ${className}`}>
      <input type="checkbox" name={name} defaultChecked={checked === undefined ? on : undefined} checked={checked} onChange={onChange && ((e) => onChange(e.target.checked))} />
      <span>{children}</span>
    </label>
  );
}
