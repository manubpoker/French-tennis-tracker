import { getApiUrl } from "./query-client";

export function getFullAssetUrl(path: string | undefined): string | undefined {
  if (!path) return undefined;
  if (path.startsWith("http://") || path.startsWith("https://")) {
    return path;
  }
  const baseUrl = getApiUrl();
  return `${baseUrl.replace(/\/$/, "")}${path}`;
}

export function formatTwitterHandle(handle: string | undefined): string {
  if (!handle) return "";
  return handle.startsWith("@") ? handle : `@${handle}`;
}

export function formatInstagramHandle(handle: string | undefined): string {
  if (!handle) return "";
  return handle.startsWith("@") ? handle : `@${handle}`;
}

export function getTwitterUrl(handle: string | undefined): string {
  if (!handle) return "";
  const cleanHandle = handle.startsWith("@") ? handle.slice(1) : handle;
  return `https://x.com/${cleanHandle}`;
}

export function getInstagramUrl(handle: string | undefined): string {
  if (!handle) return "";
  const cleanHandle = handle.startsWith("@") ? handle.slice(1) : handle;
  return `https://instagram.com/${cleanHandle}`;
}
