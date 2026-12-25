// Imports nothing through the path alias so Node can run it directly from scripts/.
const ENDPOINT = "https://opendata.fcc.gov/resource/3xyp-aqkj.json";
const TOLL_FREE_CODES = ["800", "833", "844", "855", "866", "877", "888"];
const WINDOW_DAYS = 30;
const TIMEOUT_MS = 3000;
const PHONE_FORMAT = /^\d{3}-\d{3}-\d{4}$/;

function buildUrl(now: Date): string {
  // SoQL floating timestamps take no "Z" suffix.
  const since = new Date(now.getTime() - WINDOW_DAYS * 86_400_000).toISOString().replace("Z", "");
  const prefixes = TOLL_FREE_CODES.map((code) => `caller_id_number like '${code}-%'`).join(" OR ");
  const params = new URLSearchParams({
    $select: "caller_id_number,count(*)",
    $where: `ticket_created > '${since}' AND (${prefixes})`,
    $group: "caller_id_number",
    $order: "count DESC",
    $limit: "1",
  });
  return `${ENDPOINT}?${params.toString()}`;
}

function readNumber(body: unknown): string | null {
  if (!Array.isArray(body) || body.length === 0) return null;
  const first: unknown = body[0];
  if (typeof first !== "object" || first === null) return null;
  const value = (first as Record<string, unknown>).caller_id_number;
  return typeof value === "string" && PHONE_FORMAT.test(value) ? value : null;
}

// Returns null on any failure: the demo script reports it plainly instead of throwing.
export async function findReportedDemoNumber(fetchFn: typeof fetch = fetch): Promise<string | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetchFn(buildUrl(new Date()), { signal: controller.signal });
    if (!response.ok) return null;
    return readNumber(await response.json());
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
