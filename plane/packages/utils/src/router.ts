/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

declare const process: { env?: Record<string, string | undefined> };

export const generateQueryParams = (searchParams: URLSearchParams, excludedParamKeys?: string[]): string => {
  const params = new URLSearchParams(searchParams);
  if (excludedParamKeys) {
    excludedParamKeys.forEach((key) => {
      params.delete(key);
    });
  }
  return params.toString();
};

const EXTERNAL_OR_NON_ROOT_PATH_REGEX = /^(?:[a-zA-Z][a-zA-Z\d+\-.]*:|\/\/|#|\?)/;

export const normalizeRouterBasename = (basename?: string | null): string => {
  const raw = (basename ?? "").trim();
  if (!raw || raw === "/") return "";
  const clean = raw.replace(/^\/+|\/+$/g, "").replace(/\/{2,}/g, "/");
  return clean ? `/${clean}` : "";
};

export const getAppRouterBasename = (): string => {
  if (typeof window !== "undefined") {
    const rrContextBase = (window as unknown as { __reactRouterContext?: { basename?: string } }).__reactRouterContext
      ?.basename;
    if (typeof rrContextBase === "string") {
      return normalizeRouterBasename(rrContextBase);
    }
  }

  try {
    const viteReplacedBase = process.env?.VITE_ROUTER_BASENAME;
    if (typeof viteReplacedBase === "string") {
      return normalizeRouterBasename(viteReplacedBase);
    }
  } catch {
    // Ignore ReferenceError in browser runtimes when process is not defined and not build-time replaced.
  }

  const nextPublicBase = (globalThis as unknown as { process?: { env?: Record<string, string | undefined> } }).process
    ?.env?.NEXT_PUBLIC_ROUTER_BASENAME;
  if (typeof nextPublicBase === "string") {
    return normalizeRouterBasename(nextPublicBase);
  }

  return "";
};

export const resolveBrowserAppPath = (path: string, explicitBasename?: string | null): string => {
  const cleanBase = explicitBasename !== undefined ? normalizeRouterBasename(explicitBasename) : getAppRouterBasename();
  const trimmed = (path ?? "").trim();

  if (!trimmed) {
    return cleanBase ? `${cleanBase}/` : "/";
  }

  if (EXTERNAL_OR_NON_ROOT_PATH_REGEX.test(trimmed)) {
    return trimmed;
  }

  const normalizedPath = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  if (!cleanBase) {
    return normalizedPath;
  }

  if (normalizedPath === "/") {
    return `${cleanBase}/`;
  }

  if (
    normalizedPath === cleanBase ||
    normalizedPath.startsWith(`${cleanBase}/`) ||
    normalizedPath.startsWith(`${cleanBase}?`) ||
    normalizedPath.startsWith(`${cleanBase}#`)
  ) {
    return normalizedPath;
  }

  return `${cleanBase}${normalizedPath}`;
};

export const resolveBrowserAppUrl = (path: string, origin?: string, explicitBasename?: string | null): string => {
  const trimmed = (path ?? "").trim();
  if (/^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(trimmed) || trimmed.startsWith("//")) {
    return trimmed;
  }
  const originUrl = origin ?? (typeof window !== "undefined" ? window.location.origin : "");
  const resolvedPath = resolveBrowserAppPath(trimmed, explicitBasename);
  if (!originUrl) return resolvedPath;
  return new URL(resolvedPath, originUrl).toString();
};
