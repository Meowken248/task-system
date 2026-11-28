import assert from "node:assert/strict";
import test from "node:test";
import {
  getAppRouterBasename,
  normalizeRouterBasename,
  resolveBrowserAppPath,
  resolveBrowserAppUrl,
} from "../../packages/utils/src/router.ts";

test("normalizeRouterBasename normalizes slashes and empty/root values", () => {
  assert.equal(normalizeRouterBasename(""), "");
  assert.equal(normalizeRouterBasename("/"), "");
  assert.equal(normalizeRouterBasename("/plane/"), "/plane");
  assert.equal(normalizeRouterBasename("plane/"), "/plane");
  assert.equal(normalizeRouterBasename("//plane///sub//"), "/plane/sub");
});

test("resolveBrowserAppPath prepends /plane for internal routes without double-prefixing", () => {
  assert.equal(resolveBrowserAppPath("/fiai/browse/FIAI-2/", "/plane"), "/plane/fiai/browse/FIAI-2/");
  assert.equal(
    resolveBrowserAppPath("company1/projects/28e3e90c-ca42-45d0-8915-cee1c1ed6acf/issues", "/plane/"),
    "/plane/company1/projects/28e3e90c-ca42-45d0-8915-cee1c1ed6acf/issues"
  );
  assert.equal(resolveBrowserAppPath("/", "/plane"), "/plane/");
  assert.equal(resolveBrowserAppPath("", "/plane"), "/plane/");
  // Idempotent when already prefixed
  assert.equal(resolveBrowserAppPath("/plane/fiai/browse/FIAI-2/", "/plane"), "/plane/fiai/browse/FIAI-2/");
  assert.equal(resolveBrowserAppPath("/plane", "/plane"), "/plane");
  assert.equal(
    resolveBrowserAppPath("/plane?next_path=%2Fplane%2Ffiai", "/plane"),
    "/plane?next_path=%2Fplane%2Ffiai"
  );
  // Must NOT treat /planet as already starting with /plane
  assert.equal(resolveBrowserAppPath("/planet/browse/PLT-1/", "/plane"), "/plane/planet/browse/PLT-1/");
  // Root basename (dev mode) leaves paths unprefixed
  assert.equal(resolveBrowserAppPath("/fiai/browse/FIAI-2/", "/"), "/fiai/browse/FIAI-2/");
  // External URLs, mailto, hashes, and query-only links remain untouched
  assert.equal(
    resolveBrowserAppPath("https://json.iqnb.com/plane/spaces/issues/abc/?cid=Qm123", "/plane"),
    "https://json.iqnb.com/plane/spaces/issues/abc/?cid=Qm123"
  );
  assert.equal(resolveBrowserAppPath("mailto:support@plane.so", "/plane"), "mailto:support@plane.so");
  assert.equal(resolveBrowserAppPath("#comments", "/plane"), "#comments");
});

test("resolveBrowserAppUrl builds full origin URLs with basename for task, project, and invitation links", () => {
  assert.equal(
    resolveBrowserAppUrl("/fiai/browse/FIAI-2/", "https://json.iqnb.com", "/plane"),
    "https://json.iqnb.com/plane/fiai/browse/FIAI-2/"
  );
  assert.equal(
    resolveBrowserAppUrl(
      "company1/projects/28e3e90c-ca42-45d0-8915-cee1c1ed6acf/issues",
      "https://json.iqnb.com",
      "/plane"
    ),
    "https://json.iqnb.com/plane/company1/projects/28e3e90c-ca42-45d0-8915-cee1c1ed6acf/issues"
  );
  assert.equal(
    resolveBrowserAppUrl(
      "/workspace-invitations?invitation_id=inv1&slug=fiai&token=tok1",
      "https://json.iqnb.com",
      "/plane"
    ),
    "https://json.iqnb.com/plane/workspace-invitations?invitation_id=inv1&slug=fiai&token=tok1"
  );
});

test("getAppRouterBasename reads window.__reactRouterContext.basename even when process env is absent", () => {
  const prevWindow = globalThis.window;
  const prevRouterBase = process.env.VITE_ROUTER_BASENAME;
  try {
    delete process.env.VITE_ROUTER_BASENAME;
    globalThis.window = {
      location: { origin: "https://json.iqnb.com" },
      __reactRouterContext: { basename: "/plane/" },
    };
    assert.equal(getAppRouterBasename(), "/plane");
    assert.equal(
      resolveBrowserAppUrl("/fiai/browse/FIAI-2/"),
      "https://json.iqnb.com/plane/fiai/browse/FIAI-2/"
    );
  } finally {
    if (prevWindow === undefined) {
      delete globalThis.window;
    } else {
      globalThis.window = prevWindow;
    }
    if (prevRouterBase === undefined) {
      delete process.env.VITE_ROUTER_BASENAME;
    } else {
      process.env.VITE_ROUTER_BASENAME = prevRouterBase;
    }
  }
});
