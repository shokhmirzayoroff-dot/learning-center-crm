// Push notifications to phones and browsers (Web Push, the standard every modern
// browser supports; on iPhone the app must be added to the home screen, iOS 16.4+).
// Plain module (no "server-only"): used by notify() and by the reminder timer.
//
// Keys: VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY from .env.local, or a pair the app
// creates once and keeps in the app_settings table. Don't change them later,
// or every device has to allow notifications again.
import * as webpushModule from "web-push";
import { getDb } from "./db/index.js";
import { tFor } from "../i18n/translate.js";
import { noticeLink, noticeText } from "./notice-text.js";
import { BRAND } from "../config/brand.js";

// web-push is CommonJS: Node gives it as .default, the Next server as the namespace.
const webpush = webpushModule.default ?? webpushModule;

let configured = null;

function setting(key) {
  return getDb().prepare("SELECT value FROM app_settings WHERE key = ?").pluck().get(key);
}

// The VAPID key pair (created on first use when not set in the environment).
export function vapidKeys() {
  if (configured) return configured;
  let publicKey = process.env.VAPID_PUBLIC_KEY;
  let privateKey = process.env.VAPID_PRIVATE_KEY;
  if (!publicKey || !privateKey) {
    publicKey = setting("vapid_public_key");
    privateKey = setting("vapid_private_key");
    if (!publicKey || !privateKey) {
      ({ publicKey, privateKey } = webpush.generateVAPIDKeys());
      const save = getDb().prepare("INSERT OR REPLACE INTO app_settings (key, value) VALUES (?, ?)");
      save.run("vapid_public_key", publicKey);
      save.run("vapid_private_key", privateKey);
    }
  }
  // Contact for the push services (any mailto: or https: address of the center).
  webpush.setVapidDetails(process.env.VAPID_SUBJECT || "mailto:admin@example.com", publicKey, privateKey);
  configured = { publicKey, privateKey };
  return configured;
}

export function savePushSubscription(userId, subscription, locale) {
  const { endpoint, keys } = subscription ?? {};
  if (typeof endpoint !== "string" || !/^https:\/\//.test(endpoint) || !keys?.p256dh || !keys?.auth) return false;
  getDb()
    .prepare(
      `INSERT INTO push_subscriptions (user_id, endpoint, p256dh, auth, locale) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT (endpoint) DO UPDATE SET user_id = excluded.user_id, p256dh = excluded.p256dh,
         auth = excluded.auth, locale = excluded.locale`,
    )
    .run(userId, endpoint, String(keys.p256dh), String(keys.auth), locale);
  return true;
}

export function removePushSubscription(userId, endpoint) {
  getDb().prepare("DELETE FROM push_subscriptions WHERE user_id = ? AND endpoint = ?").run(userId, String(endpoint));
}

export function countPushSubscriptions(userId) {
  return getDb().prepare("SELECT COUNT(*) FROM push_subscriptions WHERE user_id = ?").pluck().get(userId);
}

// Sends one push message to every device of the user. Never throws.
// Devices that unsubscribed (404 / 410) are forgotten.
export async function pushToUser(userId, { title, body, url, tag }) {
  const db = getDb();
  const subs = db.prepare("SELECT * FROM push_subscriptions WHERE user_id = ?").all(userId);
  if (subs.length === 0) return 0;
  vapidKeys();
  let delivered = 0;
  await Promise.all(
    subs.map(async (s) => {
      const text = typeof body === "function" ? body(s.locale) : body;
      const head = typeof title === "function" ? title(s.locale) : title;
      try {
        await webpush.sendNotification(
          { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
          JSON.stringify({ title: head, body: text, url, tag }),
          { TTL: 24 * 60 * 60, urgency: "normal" },
        );
        delivered++;
      } catch (error) {
        if (error.statusCode === 404 || error.statusCode === 410) {
          db.prepare("DELETE FROM push_subscriptions WHERE id = ?").run(s.id);
        } else {
          console.warn(`[push] user ${userId}: ${error.statusCode ?? ""} ${error.message}`);
        }
      }
    }),
  );
  return delivered;
}

// A notice (kind, ref, data) as a push message in each device's language.
// tag = same kind + ref replaces the older message on the phone instead of stacking.
export function pushNotice(userId, notice) {
  return pushToUser(userId, {
    title: BRAND.fullName,
    body: (locale) => noticeText(tFor(locale), notice),
    url: noticeLink(notice),
    tag: `${notice.kind}:${notice.ref}`,
  }).catch((error) => console.warn("[push]", error.message));
}
