// Private document storage on Supabase Storage (bucket: "datarooms").
// Server-only. Uses the REST API with the service-role key so uploads and
// signed download links never depend on Supabase Auth. Env:
//   SUPABASE_URL                 e.g. https://<ref>.supabase.co
//   SUPABASE_SERVICE_ROLE_KEY    the service-role (secret) key
// When unset, storage is treated as not configured and the data room still
// tracks document metadata (just without the file bytes).

const BUCKET = "datarooms";

function cfg() {
  const url = process.env.SUPABASE_URL || "";
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY || "";
  return { url: url.replace(/\/$/, ""), key };
}

export function storageConfigured(): boolean {
  const { url, key } = cfg();
  return Boolean(url && key);
}

function safe(name: string) {
  return name.replace(/[^a-zA-Z0-9._-]+/g, "_").slice(0, 120) || "file";
}

// Uploads bytes to a private path and returns the storage key, or null if
// storage is not configured. Throws on a real upload failure.
export async function uploadDocument(orgId: string, companyId: string, fileName: string, bytes: ArrayBuffer, contentType?: string | null): Promise<string | null> {
  const { url, key } = cfg();
  if (!url || !key) return null;
  const path = `${orgId}/${companyId}/${Date.now()}-${safe(fileName)}`;
  const res = await fetch(`${url}/storage/v1/object/${BUCKET}/${encodeURI(path)}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": contentType || "application/octet-stream", "x-upsert": "true" },
    body: Buffer.from(bytes),
  });
  if (!res.ok) throw new Error(`storage upload failed: ${res.status} ${await res.text().catch(() => "")}`.slice(0, 300));
  return path;
}

// Short-lived signed URL for a private object, or null if not configured.
export async function signedDownloadUrl(storageKey: string, expiresSec = 300): Promise<string | null> {
  const { url, key } = cfg();
  if (!url || !key) return null;
  const res = await fetch(`${url}/storage/v1/object/sign/${BUCKET}/${encodeURI(storageKey)}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ expiresIn: expiresSec }),
  });
  if (!res.ok) return null;
  const data = (await res.json()) as { signedURL?: string };
  return data.signedURL ? `${url}/storage/v1${data.signedURL}` : null;
}
