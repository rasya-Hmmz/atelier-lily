/**
 * Vercel Serverless Function — Health Check Endpoint
 * GET / HEAD /api/health
 */
export default function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.setHeader("Allow", "GET, HEAD");
    return res.status(405).json({ ok: false, error: "Method not allowed" });
  }
  if (req.method === "HEAD") {
    return res.status(200).end();
  }
  return res.status(200).json({
    ok: true,
    service: "atelier-lily-pink",
    version: "2.1.0",
    timestamp: new Date().toISOString()
  });
}
