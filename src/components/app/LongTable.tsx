"use client";

import { Children, useState } from "react";
import { ChevronDown } from "lucide-react";
import { Table } from "./Table";

/** A table that starts with its first rows and opens the rest on a tap, so a long list doesn't bury the page. */
export function LongTable({ head, wide, first = 15, more = "Show all", children }: { head: string[]; wide?: boolean; first?: number; /** The button's words, like "Show all 240 videos". */ more?: string; children: React.ReactNode }) {
  const rows = Children.toArray(children);
  const [open, setOpen] = useState(false);
  return (
    <>
      <Table head={head} wide={wide}>
        {open ? rows : rows.slice(0, first)}
      </Table>
      {!open && rows.length > first && <MoreButton onClick={() => setOpen(true)}>{more}</MoreButton>}
    </>
  );
}

/** The same for any list of rows: `className` styles the list itself. */
export function LongList({ first = 10, more = "Show all", className = "", children }: { first?: number; more?: string; className?: string; children: React.ReactNode }) {
  const rows = Children.toArray(children);
  const [open, setOpen] = useState(false);
  return (
    <>
      <ul data-dm className={`dm-list ${className}`}>
        {open ? rows : rows.slice(0, first)}
      </ul>
      {!open && rows.length > first && <MoreButton onClick={() => setOpen(true)}>{more}</MoreButton>}
    </>
  );
}

function MoreButton({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="group mt-2 flex h-12 items-center gap-2 text-[0.9688rem] text-bone transition-colors hover:text-signal">
      {children}
      <ChevronDown className="h-4 w-4 transition-transform duration-300 ease-[var(--ease-out-expo)] group-hover:translate-y-0.5" aria-hidden />
    </button>
  );
}
