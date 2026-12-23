import Link from "next/link";
import type { DirectoryRow } from "@/lib/epa-dataset";
import { countyLabel, systemName } from "@/lib/epa-directory";
import { ppb } from "@/lib/epa-labels";
import { LEAD_ACTION_LEVEL } from "@/lib/regulatory-reference";

function leadLabel([, , , , , lead, below, note]: DirectoryRow) {
  if (lead === null) return "No result";
  if (note === 1) return "Unusually high. May be an entry error.";
  const text = `${below ? "Below " : ""}${ppb(lead)}`;
  if (lead <= LEAD_ACTION_LEVEL) return text;
  return (
    <>
      <strong>{text}, above the action level</strong>
      {note === 2 ? <span className="mt-0.5 block text-xs text-ink-600 dark:text-ink-300">Far above its other results. Ask the supplier to confirm it.</span> : null}
    </>
  );
}

export function SystemTable({ rows, label, showState = false }: { rows: DirectoryRow[]; label: string; showState?: boolean }) {
  const head = ["Water system", "County", "People served", "Latest lead result", "Open health-based violations", "PFAS average above a 2024 limit"];
  return (
    <div tabIndex={0} role="region" aria-label={label} className="overflow-x-auto rounded-xl border border-hairline">
      <table className="w-full min-w-[52rem] border-collapse text-left text-sm">
        <caption className="border-b border-hairline bg-surface-sunken px-4 py-3 text-left text-xs font-semibold text-ink-700 dark:text-ink-200">
          {label}
        </caption>
        <thead>
          <tr className="border-b border-hairline bg-surface-sunken text-ink-700 dark:text-ink-200">
            {head.map((title) => <th key={title} scope="col" className="px-4 py-3 font-semibold">{title}</th>)}
          </tr>
        </thead>
        <tbody className="divide-y divide-hairline text-ink-700 dark:text-ink-200">
          {rows.map((row) => {
            const [id, , state, counties, population, , , , open, pfasAbove] = row;
            return (
              <tr key={id} className="align-top">
                <th scope="row" className="px-4 py-3 font-medium">
                  <Link href={`/pws/${id}`} prefetch={false} className="font-semibold text-ink-900 underline underline-offset-4 dark:text-white">{systemName(row)}</Link>
                  <span className="mt-0.5 block font-mono text-xs text-ink-600 dark:text-ink-300">{id}</span>
                </th>
                <td className="px-4 py-3">{countyLabel(counties)}{showState && state ? `, ${state}` : ""}</td>
                <td className="px-4 py-3 tabular-nums">{population.toLocaleString("en-US")}</td>
                <td className="px-4 py-3 tabular-nums">{leadLabel(row)}</td>
                <td className="px-4 py-3 tabular-nums">{open ? <strong>{open}</strong> : "None listed"}</td>
                <td className="px-4 py-3">{pfasAbove === null ? "No survey average" : pfasAbove ? <strong>Yes</strong> : "No"}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
