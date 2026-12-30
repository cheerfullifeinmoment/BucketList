import { describe, expect, it } from "vitest";
import loginHtml from "../../public/auth/login.html?raw";
import unauthorizedHtml from "../../public/auth/unauthorized.html?raw";
import configSource from "../../public/staticwebapp.config.json?raw";

interface RouteRule {
  route: string;
  allowedRoles?: string[];
  statusCode?: number;
}

interface SwallowConfig {
  routes: RouteRule[];
  responseOverrides?: Record<string, { redirect?: string; rewrite?: string; statusCode?: number }>;
}

const config = JSON.parse(configSource) as SwallowConfig;

describe("Azure Static Web Apps auth config", () => {
  it("allows only the invited owner role on app routes", () => {
    const rules = config.routes;
    const publicAuthIndex = rules.findIndex((rule) => rule.route === "/auth/*");
    const authApiIndex = rules.findIndex((rule) => rule.route === "/.auth/*");
    const catchAllIndex = rules.findIndex((rule) => rule.route === "/*");

    expect(rules[publicAuthIndex]?.allowedRoles).toEqual(["anonymous"]);
    expect(rules[authApiIndex]?.allowedRoles).toEqual(["anonymous"]);
    expect(catchAllIndex).toBeGreaterThan(-1);
    expect(rules[catchAllIndex].allowedRoles).toEqual(["owner"]);
    expect(publicAuthIndex).toBeLessThan(catchAllIndex);
    expect(authApiIndex).toBeLessThan(catchAllIndex);
  });

  it("only leaves Microsoft Entra ID sign-in available", () => {
    for (const provider of ["github", "google", "facebook", "twitter", "x"]) {
      const rule = config.routes.find((candidate) => candidate.route === `/.auth/login/${provider}`);
      expect(rule?.statusCode).toBe(404);
    }
    expect(config.routes.some((rule) => rule.route === "/.auth/login/aad")).toBe(false);
  });

  it("redirects anonymous users to login and shows the no-access page for non-owners", () => {
    expect(config.responseOverrides?.["401"]).toEqual({ statusCode: 302, redirect: "/auth/login.html" });
    expect(config.responseOverrides?.["403"]).toEqual({ rewrite: "/auth/unauthorized.html" });
  });

  it("serves the icon and manifest assets anonymously while keeping the app owner-only", () => {
    for (const route of [
      "/manifest.webmanifest",
      "/icons/*",
      "/apple-touch-icon.png",
      "/favicon.ico",
      "/favicon-32x32.png",
    ]) {
      expect(config.routes.find((rule) => rule.route === route)?.allowedRoles).toEqual(["anonymous"]);
    }
    expect(config.routes.find((rule) => rule.route === "/*")?.allowedRoles).toEqual(["owner"]);
  });

  it("ships login and unauthorized pages that use Microsoft sign-in and can sign out", () => {
    expect(loginHtml).toContain("/.auth/login/aad");
    expect(loginHtml).toContain("/auth/auth.css");
    expect(loginHtml).toContain("/auth/theme.js");
    expect(loginHtml).toContain('id="already-signed-in"');
    expect(unauthorizedHtml).toContain("/.auth/logout");
    expect(unauthorizedHtml).toContain("owner");
    expect(unauthorizedHtml).toContain("/auth/auth.css");
    expect(unauthorizedHtml).toContain("/auth/theme.js");
  });
});
