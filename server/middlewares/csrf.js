export function csrfProtection(req, res, next) {
  const method = (req.method || "GET").toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") {
    return next();
  }

  if (
    req.originalUrl?.startsWith("/api/payment/webhook") ||
    req.path === "/payment/webhook"
  ) {
    return next();
  }

  const customHeader = req.get("X-Requested-With");
  if (!customHeader || !String(customHeader).trim()) {
    return res.status(403).json({
      code: "CSRF_HEADER_REQUIRED",
      message: "Missing X-Requested-With header",
    });
  }

  return next();
}

export default csrfProtection;
