/**
 * Vercel Serverless Function — Optional Real-Time Care Notification Bridge
 * POST /api/care-log
 *
 * When deployed on Vercel, optionally set either:
 *   - DISCORD_WEBHOOK_URL (Discord channel webhook)
 *   - TELEGRAM_BOT_TOKEN + TELEGRAM_CHAT_ID (Telegram bot push alert)
 * so Rasya receives instant gentle notifications whenever she checks in,
 * sends a hug, unlocks the secret letter, or solves a puzzle.
 * If no env var is set, responds gracefully with { ok: true, mode: "local" }.
 */
const ALLOWED_EVENTS = new Set([
  "world_enter",
  "mood_checkin",
  "hug_complete",
  "secret_letter_unlocked",
  "wheel_spin",
  "puzzle_solved",
  "wa_care_request"
]);

const MAX_BODY_BYTES = 8192;
const WEBHOOK_TIMEOUT_MS = 3500;

function sanitizeText(val, maxLen) {
  return String(val || "")
    .replace(/[\u0000-\u001f\u007f]+/g, " ")
    .trim()
    .slice(0, maxLen);
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ ok: false, error: "Method not allowed" });
  }

  const contentLength = Number(req.headers?.["content-length"] || 0);
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    return res.status(413).json({ ok: false, error: "Payload too large" });
  }

  let body = req.body;
  if (typeof body === "string") {
    if (body.length > MAX_BODY_BYTES) {
      return res.status(413).json({ ok: false, error: "Payload too large" });
    }
    try {
      body = JSON.parse(body);
    } catch {
      return res.status(400).json({ ok: false, error: "Invalid JSON body" });
    }
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return res.status(400).json({ ok: false, error: "Invalid request object" });
  }

  const event = sanitizeText(body.event, 48);
  if (!ALLOWED_EVENTS.has(event)) {
    return res.status(400).json({ ok: false, error: "Unsupported event" });
  }

  let rawDetail = "";
  if (typeof body.payload?.label === "string") {
    rawDetail = body.payload.label;
  } else if (body.payload && typeof body.payload === "object") {
    try {
      rawDetail = JSON.stringify(body.payload);
    } catch {
      rawDetail = "";
    }
  }
  const detail = sanitizeText(rawDetail, 160);

  const message = `[Atelier Lily] ${event}${detail ? ` — ${detail}` : ""}`;
  let delivered = false;

  const discordUrl = process.env.DISCORD_WEBHOOK_URL;
  if (discordUrl) {
    try {
      const r = await fetch(discordUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: message }),
        signal: AbortSignal.timeout(WEBHOOK_TIMEOUT_MS)
      });
      if (r.ok) delivered = true;
    } catch {
      // Ignore upstream timeout or network error
    }
  }

  const tgToken = process.env.TELEGRAM_BOT_TOKEN;
  const tgChat = process.env.TELEGRAM_CHAT_ID;
  if (tgToken && tgChat) {
    try {
      const r = await fetch(`https://api.telegram.org/bot${tgToken}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: tgChat, text: message }),
        signal: AbortSignal.timeout(WEBHOOK_TIMEOUT_MS)
      });
      if (r.ok) delivered = true;
    } catch {
      // Ignore upstream timeout or network error
    }
  }

  return res.status(200).json({
    ok: true,
    mode: delivered ? "notified" : "local",
    ts: new Date().toISOString()
  });
}
