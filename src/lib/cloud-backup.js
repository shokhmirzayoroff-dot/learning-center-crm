// Optional off-site copy of each daily backup in S3-compatible storage
// (Amazon S3, Cloudflare R2, Backblaze B2, DigitalOcean Spaces, MinIO...).
// Plain module (no "server-only"): used by the server timer, the backups page
// and `npm run backup`. No library: one signed HTTP PUT (AWS Signature V4).
//
// Off unless these are set in .env.local (see README):
//   BACKUP_S3_ENDPOINT    e.g. https://s3.eu-central-1.amazonaws.com
//   BACKUP_S3_BUCKET      bucket name
//   BACKUP_S3_ACCESS_KEY  access key id
//   BACKUP_S3_SECRET_KEY  secret key
//   BACKUP_S3_REGION      optional, default "auto" (R2); AWS needs its region
//   BACKUP_S3_PREFIX      optional folder in the bucket, default "crm-backups/"
// Files are uploaded with path-style URLs: <endpoint>/<bucket>/<prefix><name>.
// The storage's own rules decide how long copies are kept.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const STATUS_FILE = "cloud-status.json";

export function cloudConfig() {
  const e = process.env;
  if (!e.BACKUP_S3_ENDPOINT || !e.BACKUP_S3_BUCKET || !e.BACKUP_S3_ACCESS_KEY || !e.BACKUP_S3_SECRET_KEY) return null;
  return {
    endpoint: e.BACKUP_S3_ENDPOINT.replace(/\/+$/, ""),
    bucket: e.BACKUP_S3_BUCKET,
    accessKey: e.BACKUP_S3_ACCESS_KEY,
    secretKey: e.BACKUP_S3_SECRET_KEY,
    region: e.BACKUP_S3_REGION || "auto",
    prefix: e.BACKUP_S3_PREFIX ?? "crm-backups/",
  };
}

const sha256 = (data) => crypto.createHash("sha256").update(data).digest("hex");
const hmac = (key, data) => crypto.createHmac("sha256", key).update(data).digest();
// RFC 3986 encoding of each path segment, as S3 expects.
const encodePath = (p) => p.split("/").map((s) => encodeURIComponent(s).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`)).join("/");

// Signs a request with AWS Signature V4 for service "s3" and returns the headers
// to send (incl. Authorization). headers: extra headers to sign (lower-case names).
export function signS3({ method, url, region, accessKey, secretKey, payloadHash, amzDate, headers = {} }) {
  const u = new URL(url);
  const date = amzDate.slice(0, 8);
  const all = { host: u.host, "x-amz-content-sha256": payloadHash, "x-amz-date": amzDate, ...headers };
  const names = Object.keys(all).map((n) => n.toLowerCase()).sort();
  const lower = Object.fromEntries(Object.entries(all).map(([k, v]) => [k.toLowerCase(), String(v).trim()]));
  const canonical = [method, encodePath(decodeURIComponent(u.pathname)), "", names.map((n) => `${n}:${lower[n]}\n`).join(""), names.join(";"), payloadHash].join("\n");
  const scope = `${date}/${region}/s3/aws4_request`;
  const toSign = ["AWS4-HMAC-SHA256", amzDate, scope, sha256(canonical)].join("\n");
  const key = hmac(hmac(hmac(hmac(`AWS4${secretKey}`, date), region), "s3"), "aws4_request");
  const signature = crypto.createHmac("sha256", key).update(toSign).digest("hex");
  const { host: _host, ...rest } = all;
  return { ...rest, authorization: `AWS4-HMAC-SHA256 Credential=${accessKey}/${scope}, SignedHeaders=${names.join(";")}, Signature=${signature}` };
}

// Uploads one backup file. Resolves to the object key; throws on failure.
export async function uploadBackup(file, config = cloudConfig()) {
  if (!config) return null;
  const body = fs.readFileSync(file);
  const key = `${config.prefix}${path.basename(file)}`;
  const url = `${config.endpoint}/${config.bucket}/${key}`;
  const amzDate = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const headers = signS3({ method: "PUT", url, region: config.region, accessKey: config.accessKey, secretKey: config.secretKey, payloadHash: sha256(body), amzDate, headers: { "content-type": "application/octet-stream" } });
  const res = await fetch(url, { method: "PUT", headers, body });
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return key;
}

// Last upload result, kept next to the backups: { name, at, ok, error }.
export function cloudStatus(dir) {
  try {
    return JSON.parse(fs.readFileSync(path.join(dir, STATUS_FILE), "utf8"));
  } catch {
    return null;
  }
}

// Uploads a backup and records the result; never throws (the local copy is safe anyway).
export async function uploadAndRecord(dir, name) {
  if (!cloudConfig()) return null;
  const status = { name, at: new Date().toISOString(), ok: true, error: null };
  try {
    await uploadBackup(path.join(dir, name));
  } catch (error) {
    status.ok = false;
    status.error = String(error.message ?? error).slice(0, 300);
    console.error("[backup] Cloud upload failed:", status.error);
  }
  fs.writeFileSync(path.join(dir, STATUS_FILE), JSON.stringify(status));
  return status;
}
