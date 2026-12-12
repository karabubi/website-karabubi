import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { Hono } from "hono";
import { cors } from "hono/cors";
import { secureHeaders } from "hono/secure-headers";

import {
  selectRateLimit,
  rateLimitMiddleware
} from "../src/rate-limit.mjs";

const origin = "https://saleh-alkarabubi.site";
const ip = "192.0.2.10";

const config = JSON.parse(
  readFileSync(
    new URL("../wrangler.jsonc", import.meta.url),
    "utf8"
  )
);

function createMockEnv() {
  const env = {};

  for (const binding of config.ratelimits) {
    const counts = new Map();

    env[binding.name] = {
      async limit({ key }) {
        const count = (counts.get(key) || 0) + 1;
        counts.set(key, count);

        return {
          success: count <= binding.simple.limit
        };
      }
    };
  }

  return env;
}

function createApp() {
  const app = new Hono();

  app.use("*", secureHeaders({
    xContentTypeOptions: "nosniff"
  }));

  app.use("/api/*", cors({
    origin: [origin],
    credentials: true,
    allowMethods: [
      "GET", "POST", "PUT",
      "PATCH", "DELETE", "OPTIONS"
    ],
    allowHeaders: [
      "Content-Type", "Authorization"
    ]
  }));

  app.use("/api/*", rateLimitMiddleware);

  app.all("/api/*", c =>
    c.json({ reachedHandler: true })
  );

  return app;
}

function request(
  app,
  env,
  path,
  method = "GET",
  clientIP = ip,
  extraHeaders = {}
) {
  const headers = {
    Origin: origin,
    ...extraHeaders
  };

  if (clientIP !== null) {
    headers["CF-Connecting-IP"] = clientIP;
  }

  return app.request(
    path,
    { method, headers },
    env
  );
}

const routes = [
  ["POST", "/api/auth/login", "RATE_LOGIN"],
  ["POST", "/api/auth/login/", "RATE_LOGIN"],
  ["POST", "/api/auth/register", "RATE_REGISTER"],
  ["POST", "/api/auth/logout", "RATE_LOGOUT"],
  ["GET", "/api/auth/me", "RATE_AUTH_ME"],
  ["HEAD", "/api/auth/me", "RATE_AUTH_ME"],
  ["POST", "/api/analytics/visit", "RATE_ANALYTICS"],
  ["GET", "/api/analytics/stats", "RATE_PRIVATE"],
  ["GET", "/api/gallery", "RATE_PUBLIC"],
  ["GET", "/api/videos", "RATE_PUBLIC"],
  ["GET", "/api/wisdom/random", "RATE_PUBLIC"],
  ["GET", "/api/wisdom-poetry/random", "RATE_PUBLIC"],
  ["GET", "/api/literary-reflections/random", "RATE_PUBLIC"],
  ["GET", "/api/private/dashboard", "RATE_PRIVATE"],
  ["GET", "/api/private/documents", "RATE_PRIVATE"],
  ["GET", "/api/admin-test", "RATE_PRIVATE"],
  ["POST", "/api/private/photos", "RATE_PRIVATE_UPLOAD"],
  ["POST", "/api/private/documents", "RATE_PRIVATE_UPLOAD"],
  ["PATCH", "/api/gallery/123", "RATE_ADMIN_WRITE"],
  ["DELETE", "/api/videos/123", "RATE_ADMIN_WRITE"],
  ["POST", "/api/wisdom/", "RATE_ADMIN_WRITE"],
  ["GET", "/api/health", null],
  ["GET", "/api/db-health", null],
  ["HEAD", "/api/r2-health", null],
  ["GET", "/api/videos/stream/test.mp4", null],
  ["OPTIONS", "/api/auth/login", null],
  ["GET", "/", null]
];

for (const [method, path, expected] of routes) {
  test(`Route: ${method} ${path}`, () => {
    assert.equal(
      selectRateLimit(method, path),
      expected
    );
  });
}

test("Login limit: first 5 allowed, sixth blocked", async () => {
  const app = createApp();
  const env = createMockEnv();

  for (let i = 0; i < 5; i++) {
    const res = await request(
      app, env, "/api/auth/login", "POST"
    );

    assert.equal(res.status, 200);
  }

  const res = await request(
    app, env, "/api/auth/login", "POST"
  );

  assert.equal(res.status, 429);
  assert.equal(res.headers.get("Retry-After"), "60");
  assert.equal(res.headers.get("Cache-Control"), "no-store");

  assert.equal(
    res.headers.get("X-Content-Type-Options"),
    "nosniff"
  );

  assert.equal(
    res.headers.get("Access-Control-Allow-Origin"),
    origin
  );

  const body = await res.json();

  assert.equal(body.error, "Too many requests");
  assert.equal(body.retryAfter, 60);
  assert.equal(body.reachedHandler, undefined);
});

test("Independent client IP counters", async () => {
  const app = createApp();
  const env = createMockEnv();

  for (let i = 0; i < 5; i++) {
    await request(app, env, "/api/auth/login", "POST");
  }

  assert.equal(
    (await request(
      app, env, "/api/auth/login", "POST"
    )).status,
    429
  );

  assert.equal(
    (await request(
      app, env, "/api/auth/login", "POST",
      "192.0.2.20"
    )).status,
    200
  );
});

test("Independent login and registration counters", async () => {
  const app = createApp();
  const env = createMockEnv();

  for (let i = 0; i < 6; i++) {
    await request(app, env, "/api/auth/login", "POST");
  }

  assert.equal(
    (await request(
      app, env, "/api/auth/register", "POST"
    )).status,
    200
  );

  assert.equal(
    (await request(
      app, env, "/api/gallery"
    )).status,
    200
  );
});

test("Missing rate limiting binding returns 503", async () => {
  const res = await request(
    createApp(), {}, "/api/auth/login", "POST"
  );

  assert.equal(res.status, 503);
  assert.equal(res.headers.get("Cache-Control"), "no-store");
});

test("Binding failure returns 503", async () => {
  const env = {
    RATE_LOGIN: {
      async limit() {
        throw new Error("Mock service failure");
      }
    }
  };

  const res = await request(
    createApp(), env, "/api/auth/login", "POST"
  );

  assert.equal(res.status, 503);
  assert.equal(
    (await res.json()).error,
    "Service temporarily unavailable"
  );
});

test("Health endpoints bypass rate limiting", async () => {
  for (const path of [
    "/api/health",
    "/api/db-health",
    "/api/r2-health"
  ]) {
    const res = await request(createApp(), {}, path);
    assert.equal(res.status, 200);
  }
});

test("Video streaming bypasses current limiter", async () => {
  const res = await request(
    createApp(), {}, "/api/videos/stream/test.mp4"
  );

  assert.equal(res.status, 200);
});

test("CORS preflight works without a limiter", async () => {
  const res = await request(
    createApp(),
    {},
    "/api/auth/login",
    "OPTIONS",
    ip,
    {
      "Access-Control-Request-Method": "POST",
      "Access-Control-Request-Headers": "content-type"
    }
  );

  assert.equal(res.status, 204);

  assert.equal(
    res.headers.get("Access-Control-Allow-Origin"),
    origin
  );
});

test("X-Forwarded-For cannot reset the counter", async () => {
  const app = createApp();
  const env = createMockEnv();

  for (let i = 0; i < 5; i++) {
    await request(app, env, "/api/auth/login", "POST");
  }

  const res = await request(
    app, env, "/api/auth/login", "POST", ip,
    { "X-Forwarded-For": "198.51.100.55" }
  );

  assert.equal(res.status, 429);
});

test("Missing IP uses shared fallback counter", async () => {
  const app = createApp();
  const env = createMockEnv();

  for (let i = 0; i < 5; i++) {
    assert.equal(
      (await request(
        app, env, "/api/auth/login", "POST", null
      )).status,
      200
    );
  }

  assert.equal(
    (await request(
      app, env, "/api/auth/login", "POST", null
    )).status,
    429
  );
});

test("Private uploads have independent limits", async () => {
  const app = createApp();
  const env = createMockEnv();

  for (let i = 0; i < 20; i++) {
    assert.equal(
      (await request(
        app, env, "/api/private/documents", "POST"
      )).status,
      200
    );
  }

  assert.equal(
    (await request(
      app, env, "/api/private/photos", "POST"
    )).status,
    429
  );

  assert.equal(
    (await request(
      app, env, "/api/private/documents"
    )).status,
    200
  );
});
