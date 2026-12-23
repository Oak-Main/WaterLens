import Link from "next/link";
import type { ReactNode } from "react";
import { Badge, Card, Stat } from "@/components/ui";
import { contaminantPage } from "@/lib/contaminant-facts";
import { EPA_DATA, type HealthViolation, type LeadCopperPeriod, type PfasRow, type SystemRecord } from "@/lib/epa-dataset";
import {
  contaminantLabel, displayName, isLeadSpike, monthYear, OWNER, periodLabel, placeLabel, ppb, PRIMARY_SOURCE, unitLabel,
  VIOLATION_STATUS, violationLabel,
} from "@/lib/epa-labels";
import { formatDate } from "@/lib/format";
import { epaWaterSystemUrl } from "@/lib/public-water-systems";
import {
  LCRI_RULE, LEAD_ACTION_LEVEL, LEAD_ACTION_LEVEL_2027, PFAS_COMPLIANCE_DATE, PFAS_CODES, PFAS_LIMITS, PFAS_RULE,
} from "@/lib/regulatory-reference";

const LINK = "font-medium text-brand-700 underline underline-offset-4 dark:text-brand-300";
const BODY = "text-sm leading-relaxed text-ink-700 dark:text-ink-200";
const windowStart = monthYear(EPA_DATA.violationsFrom);
const reportedThrough = monthYear(EPA_DATA.sdwisThrough);

/** Emphasis comes from weight, never from an alarm colour (DESIGN.md). */
function Finding({ above, children }: { above: boolean; children: ReactNode }) {
  return (
    <Badge className={above
      ? "border-ink-900 bg-ink-900 text-white dark:border-white dark:bg-white dark:text-ink-900"
      : "border-ink-200 bg-ink-100 text-ink-700 dark:border-white/15 dark:bg-white/10 dark:text-ink-200"}>
      {children}
    </Badge>
  );
}

function Table({ label, head, children }: { label: string; head: string[]; children: ReactNode }) {
  return (
    <div tabIndex={0} role="region" aria-label={label} className="mt-5 overflow-x-auto rounded-xl border border-hairline">
      <table className="w-full min-w-[34rem] border-collapse text-left text-sm">
        <caption className="border-b border-hairline bg-surface-sunken px-4 py-3 text-left text-xs font-semibold text-ink-700 dark:text-ink-200">
          {label}
        </caption>
        <thead>
          <tr className="border-b border-hairline bg-surface-sunken text-ink-700 dark:text-ink-200">
            {head.map((title) => <th key={title} scope="col" className="px-4 py-3 font-semibold">{title}</th>)}
          </tr>
        </thead>
        <tbody className="divide-y divide-hairline text-ink-700 dark:text-ink-200">{children}</tbody>
      </table>
    </div>
  );
}

function Block({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id}>
      <Card className="p-6 sm:p-8">
        <h3 id={id} className="scroll-mt-28 text-title-2 text-ink-900 dark:text-white">{title}</h3>
        {children}
      </Card>
    </section>
  );
}

function Lead({ system }: { system: SystemRecord }) {
  const periods = system.lead ?? [];
  const latest: LeadCopperPeriod | undefined = periods[0];
  const copper = system.copper?.[0];
  return (
    <Block id="lead-and-copper" title="Lead and copper">
      {latest ? (
        <>
          <div className="mt-5 flex flex-wrap items-end gap-x-6 gap-y-3">
            <Stat value={(latest[3] ? "Below " : "") + ppb(latest[2])} label="Lead, latest 90th percentile" sub={periodLabel(latest[0], latest[1])} />
            {latest[4]
              ? <Finding above={false}>Unusually high. Ask the supplier to confirm it.</Finding>
              : <Finding above={latest[2] > LEAD_ACTION_LEVEL}>
                  {latest[2] > LEAD_ACTION_LEVEL ? "Above" : "Not above"} the {ppb(LEAD_ACTION_LEVEL)} action level
                </Finding>}
          </div>
          {isLeadSpike(periods) ? (
            <p className={`mt-4 max-w-3xl ${BODY}`}>
              <strong>This result is far above every other result listed for this system.</strong> EPA’s file doesn’t explain why. It could be a real spike or an entry error, so ask the supplier to confirm it.
            </p>
          ) : null}
          <p className={`mt-4 max-w-3xl ${BODY}`}>
            Nine in ten taps sampled had lead at or below this level. The rest could be higher, and your own tap may differ.
            {!latest[4] && latest[2] > LEAD_ACTION_LEVEL_2027 && latest[2] <= LEAD_ACTION_LEVEL
              ? ` This result is above the ${ppb(LEAD_ACTION_LEVEL_2027)} level that starts November 1, 2027.`
              : ""}{" "}
            The federal health goal for lead is zero. <a href={LCRI_RULE} className={LINK}>EPA’s lead rule</a>
          </p>
          <Table label="Lead: 90th percentile by monitoring period" head={["Monitoring period", "Result", `Compared with ${ppb(LEAD_ACTION_LEVEL)}`]}>
            {periods.map(([begin, end, value, below, flagged], index) => (
              <tr key={`${begin}-${end}`}>
                <th scope="row" className="px-4 py-3 font-medium">{periodLabel(begin, end)}</th>
                <td className="px-4 py-3 font-mono tabular-nums">{below ? "Below " : ""}{ppb(value)}</td>
                <td className="px-4 py-3">
                  {flagged ? "Unusually high. May be an entry error." : value > LEAD_ACTION_LEVEL ? <strong>Above</strong> : "Not above"}
                  {isLeadSpike(periods, index) ? <span className="mt-0.5 block text-xs text-ink-600 dark:text-ink-300">Far above the other periods</span> : null}
                </td>
              </tr>
            ))}
          </Table>
          <p className="mt-3 text-xs leading-relaxed text-ink-600 dark:text-ink-300">
            Dates are monitoring periods, so a period can end after the file date. A result of 0 is shown as EPA lists it. Where EPA lists more than one result for a period, we show the highest.
          </p>
        </>
      ) : (
        <p className={`mt-4 max-w-3xl ${BODY}`}>
          EPA’s file has no lead result for this system since {windowStart}. Ask the supplier for its latest lead testing.
        </p>
      )}
      <p className={`mt-5 max-w-3xl ${BODY}`}>
        <strong>Copper:</strong>{" "}
        {copper
          ? <>the latest listed 90th percentile is {copper[2]} mg/L for {periodLabel(copper[0], copper[1])}, above the 1.3 mg/L action level.{copper[4] ? " That is unusually high, so ask the supplier to confirm it." : ""}</>
          : <>EPA’s file has no copper result for this system since {windowStart}. In that time the file lists only results above the 1.3 mg/L action level, so ask the supplier for its copper testing.</>}
      </p>
    </Block>
  );
}

function ViolationRow({ item }: { item: HealthViolation }) {
  const [begin, end, , , contaminant, measure, unit, limit, status, returned] = item;
  const { type, detail } = violationLabel(item);
  const open = status === "U" || status === "D";
  const page = contaminantPage(contaminant);
  return (
    <tr className="align-top">
      <th scope="row" className="px-4 py-3 font-medium">{periodLabel(begin, end)}</th>
      <td className="px-4 py-3">
        <span className="font-semibold text-ink-900 dark:text-white">
          {page
            ? <Link href={page} className="underline underline-offset-4">{contaminantLabel(contaminant)}</Link>
            : contaminantLabel(contaminant)}
        </span>
        <span className="mt-0.5 block">{type}</span>
        <span className="mt-0.5 block text-xs text-ink-600 dark:text-ink-300">{detail}</span>
      </td>
      <td className="px-4 py-3">
        {measure != null
          ? <>{measure} {unit ? unitLabel(unit) : ""}{limit && limit !== "TT" ? <span className="block text-xs text-ink-600 dark:text-ink-300">Limit {unitLabel(limit)}</span> : null}</>
          : "Not listed"}
      </td>
      <td className="px-4 py-3">
        {open ? <strong>{VIOLATION_STATUS[status]}</strong> : VIOLATION_STATUS[status]}
        {status === "R" && returned ? <span className="block text-xs text-ink-600 dark:text-ink-300">{formatDate(returned)}</span> : null}
      </td>
    </tr>
  );
}

function Violations({ system }: { system: SystemRecord }) {
  const { health, other } = system;
  const s = (n: number) => (n === 1 ? "" : "s");
  return (
    <Block id="violations" title="Violations">
      {health ? (
        <>
          <div className="mt-5 flex flex-wrap items-end gap-x-6 gap-y-3">
            <Stat value={health.total} label={`Health-based violation${s(health.total)}`} sub={`Since ${windowStart}, plus any older ones still open`} />
            <Finding above={health.open > 0}>{health.open ? `${health.open} still open` : "None still open"}</Finding>
          </div>
          <Table label="Health-based violations, newest first" head={["Period", "What EPA lists", "Result", "Status"]}>
            {health.items.map((item, index) => <ViolationRow key={index} item={item} />)}
          </Table>
          {health.total > health.items.length ? (
            <p className="mt-3 text-sm">
              This table shows the newest {health.items.length}. <a href={epaWaterSystemUrl(system.id)} className={LINK}>See all of them at EPA</a>
            </p>
          ) : null}
          <p className="mt-3 text-xs leading-relaxed text-ink-600 dark:text-ink-300">
            One problem can appear once for each period or substance. “Archived” means EPA no longer counts the violation toward the system’s status, although it isn’t marked resolved.
          </p>
        </>
      ) : (
        <p className={`mt-4 max-w-3xl ${BODY}`}>
          EPA’s records list no health-based violations since {windowStart}, and no older ones still open. States report these to EPA, and some reports arrive late or not at all.
        </p>
      )}
      {other ? (
        <p className={`mt-5 max-w-3xl ${BODY}`}>
          <strong>Testing and reporting:</strong> EPA also lists {other.total.toLocaleString("en-US")} monitoring, reporting or public notice violation{s(other.total)} since {windowStart}, with {other.open ? other.open.toLocaleString("en-US") : "none"} still open. A missed test means there may be no result to show.
        </p>
      ) : null}
    </Block>
  );
}

function PfasResult({ row: [name, samples, detections, highest, average, reporting, above] }: { row: PfasRow }) {
  const limit = PFAS_LIMITS[name];
  const code = PFAS_CODES[name];
  return (
    <tr>
      <th scope="row" className="px-4 py-3 font-medium">
        {code ? <Link href={`/contaminants/${code}`} className="underline underline-offset-4">{name === "HFPO-DA" ? "GenX (HFPO-DA)" : name}</Link> : name}
      </th>
      <td className="px-4 py-3 tabular-nums">{detections} of {samples}</td>
      <td className="px-4 py-3 tabular-nums">{detections ? `${highest} ng/L` : `None at or above ${reporting} ng/L`}</td>
      <td className="px-4 py-3 tabular-nums">{average == null ? "Not enough samples" : detections ? `${average} ng/L` : "—"}</td>
      <td className="px-4 py-3">
        {limit ? <>{limit} ng/L{above ? <strong className="block">Average is above</strong> : null}</> : "No individual limit"}
      </td>
    </tr>
  );
}

function Pfas({ system }: { system: SystemRecord }) {
  const pfas = system.pfas;
  const lithium = pfas?.rows.find(([name]) => name === "lithium");
  return (
    <Block id="pfas" title="PFAS">
      {pfas ? (
        <>
          <p className={`mt-4 max-w-3xl ${BODY}`}>
            EPA’s national survey tested this system’s treated water for 29 PFAS from {monthYear(pfas.from)} to {monthYear(pfas.to)}. The table shows the substances in EPA’s 2024 rule and any others found.
          </p>
          <Table label="PFAS survey results (UCMR 5)" head={["Substance", "Samples with a detection", "Highest result", "Highest location average", "2024 federal limit"]}>
            {pfas.rows.filter(([name]) => name !== "lithium").map((row) => <PfasResult key={row[0]} row={row} />)}
          </Table>
          <p className="mt-3 text-xs leading-relaxed text-ink-600 dark:text-ink-300">
            These results are not compliance findings. Systems have until {PFAS_COMPLIANCE_DATE} to meet the 2024 limits, and EPA has proposed changes to them. An average counts each result below the reporting level as zero, as EPA does. <a href={PFAS_RULE} className={LINK}>EPA’s PFAS rule</a>
          </p>
          {lithium ? (
            <p className={`mt-4 max-w-3xl ${BODY}`}>
              <strong>Lithium:</strong> the same survey {lithium[2] ? `found it in ${lithium[2]} of ${lithium[1]} samples, up to ${lithium[3]} µg/L` : `found none at or above ${lithium[5]} µg/L in ${lithium[1]} samples`}. It has no federal drinking water limit.
            </p>
          ) : null}
        </>
      ) : (
        <p className={`mt-4 max-w-3xl ${BODY}`}>
          EPA’s national PFAS survey has no results for this system. The survey covered systems serving 3,300 people or more and a sample of smaller ones. Ask the supplier whether it has tested.
        </p>
      )}
    </Block>
  );
}

export function SystemFacts({ system }: { system: SystemRecord }) {
  const place = placeLabel(system);
  const facts: [string, ReactNode][] = [
    ["EPA system ID", <span key="id" className="font-mono">{system.id}</span>],
    ["People served", system.population.toLocaleString("en-US")],
    ["Main water source", (system.source && PRIMARY_SOURCE[system.source]) || "Not listed"],
    ["Owner", (system.owner && OWNER[system.owner]) || "Not listed"],
    ...(place ? [["County and state", place] as [string, ReactNode]] : []),
  ];
  return (
    <>
      <dl className="grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-3 lg:grid-cols-5">
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt className="text-xs font-medium text-ink-600 dark:text-ink-300">{label}</dt>
            <dd className="mt-1 text-sm font-semibold text-ink-900 dark:text-white">{value}</dd>
          </div>
        ))}
      </dl>
      {system.sellers ? (
        <p className={`mt-5 max-w-3xl ${BODY}`}>
          EPA lists other systems as selling water to this one. Tests of that water may appear in the seller’s records:{" "}
          {system.sellers.map(([id, name], index) => (
            <span key={id}>{index ? ", " : ""}<Link href={`/pws/${id}`} className={LINK}>{displayName(name) || id}</Link></span>
          ))}.
        </p>
      ) : null}
    </>
  );
}

/** Everything EPA's files hold on one system. Used by /results and /pws/[pwsid]. */
export function SystemRecords({ system }: { system: SystemRecord }) {
  return (
    <div className="space-y-6">
      <Lead system={system} />
      <Violations system={system} />
      <Pfas system={system} />
      <Block id="sources" title="Where these records come from">
        <p className={`mt-4 max-w-3xl ${BODY}`}>
          Violations, lead and copper come from EPA’s quarterly drinking water file, which covers records reported to EPA through {reportedThrough}. PFAS results come from EPA’s completed UCMR 5 survey. We downloaded both on {formatDate(EPA_DATA.retrieved)}. Newer results or notices may exist, so follow any notice from the supplier or health department.
        </p>
        <ul className={`mt-4 space-y-2 ${BODY}`}>
          <li><a href={epaWaterSystemUrl(system.id)} className={LINK}>This system’s record at EPA</a></li>
          <li><a href="https://www.epa.gov/ccr" className={LINK}>Find the supplier’s annual water quality report</a></li>
          <li><Link href="/methodology" className={LINK}>How we match and read these records</Link></li>
        </ul>
      </Block>
    </div>
  );
}
