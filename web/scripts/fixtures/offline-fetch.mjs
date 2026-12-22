// This preload keeps the production smoke server offline. Pages read EPA's records
// from data/epa, so any request to another host is a bug that the route test reports.
const fetchNormally = globalThis.fetch;

globalThis.fetch = (input, init) => {
  const target = new URL(typeof input === "object" && "url" in input ? input.url : input);
  if (["localhost", "127.0.0.1", "[::1]"].includes(target.hostname)) {
    return fetchNormally(input, init);
  }
  console.error(`Unexpected external request: ${target.origin}${target.pathname}`);
  return Promise.resolve(new Response(null, { status: 503 }));
};
