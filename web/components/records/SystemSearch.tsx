/** A plain GET form, so it works before scripts load. */
export function SystemSearch({ query = "" }: { query?: string }) {
  return (
    <form action="/pws/search" method="get" role="search" aria-label="Water system name search" className="max-w-2xl">
      <label htmlFor="system-search" className="text-sm font-semibold text-ink-900 dark:text-white">
        Search by system name, county or EPA system ID
      </label>
      <div className="mt-2 flex flex-col gap-2 sm:flex-row">
        <input
          id="system-search"
          name="q"
          type="search"
          required
          minLength={2}
          maxLength={80}
          defaultValue={query}
          autoComplete="off"
          placeholder="Example: Cedar Rapids"
          className="w-full rounded-lg border border-ink-400 bg-surface-raised px-4 py-3 text-base text-ink-900 placeholder:text-ink-500 focus:outline-none focus:ring-2 focus:ring-brand-400 dark:border-white/40 dark:text-white dark:placeholder:text-ink-300"
        />
        <button
          type="submit"
          className="rounded-lg bg-brand-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-700"
        >
          Search
        </button>
      </div>
    </form>
  );
}
