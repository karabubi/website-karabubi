// Cloudflare Workers API rate limiting.
// Authentication and authorization remain independent.

const healthPaths = new Set([
  "/api/health",
  "/api/db-health",
  "/api/r2-health"
]);

export function selectRateLimit(method, pathname) {
  method = method.toUpperCase();

  const path = pathname.replace(/\/+$/, "") || "/";

  if (method === "OPTIONS") {
    return null;
  }

  if (!path.startsWith("/api/")) {
    return null;
  }

  if (
    (method === "GET" || method === "HEAD") &&
    healthPaths.has(path)
  ) {
    return null;
  }

  if (
    (method === "GET" || method === "HEAD") &&
    path.startsWith("/api/videos/stream/")
  ) {
    return null;
  }

  if (method === "POST") {
    if (path === "/api/auth/login") {
      return "RATE_LOGIN";
    }

    if (path === "/api/auth/register") {
      return "RATE_REGISTER";
    }

    if (path === "/api/auth/logout") {
      return "RATE_LOGOUT";
    }

    if (path === "/api/analytics/visit") {
      return "RATE_ANALYTICS";
    }

    if (
      path === "/api/private/photos" ||
      path === "/api/private/documents"
    ) {
      return "RATE_PRIVATE_UPLOAD";
    }
  }

  if (
    (method === "GET" || method === "HEAD") &&
    path === "/api/auth/me"
  ) {
    return "RATE_AUTH_ME";
  }

  const writeMethods = [
    "POST", "PUT", "PATCH", "DELETE"
  ];

  if (writeMethods.includes(method)) {
    return "RATE_ADMIN_WRITE";
  }

  if (
    path.startsWith("/api/private/") ||
    path.startsWith("/api/auth/") ||
    path === "/api/admin-test" ||
    path === "/api/analytics/stats"
  ) {
    return "RATE_PRIVATE";
  }

  return "RATE_PUBLIC";
}

export async function rateLimitMiddleware(c, next) {
  const bindingName = selectRateLimit(
    c.req.method,
    c.req.path
  );

  if (!bindingName) {
    return next();
  }

  // Never trust arbitrary X-Forwarded-For values.
  const clientIP =
    c.req.header("CF-Connecting-IP")?.trim() ||
    "unknown-client";

  const limiter = c.env?.[bindingName];

  if (!limiter || typeof limiter.limit !== "function") {
    console.error("Rate limit binding unavailable", {
      binding: bindingName
    });

    c.header("Cache-Control", "no-store");

    return c.json({
      error: "Service temporarily unavailable"
    }, 503);
  }

  let result;

  try {
    result = await limiter.limit({
      key: `website:v1:${clientIP}`
    });
  } catch {
    console.error("Rate limiting check failed", {
      binding: bindingName
    });

    c.header("Cache-Control", "no-store");

    return c.json({
      error: "Service temporarily unavailable"
    }, 503);
  }

  if (result?.success !== true) {
    c.header("Retry-After", "60");
    c.header("Cache-Control", "no-store");

    return c.json({
      error: "Too many requests",
      message: "Please try again later",
      retryAfter: 60
    }, 429);
  }

  return next();
}
