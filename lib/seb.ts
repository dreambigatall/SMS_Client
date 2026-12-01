/**
 * Safe Exam Browser helpers.
 *
 * SEB adds X-SafeExamBrowser-* hash headers to requests on its own; the
 * backend checks those first. As a fallback we also forward the values from
 * SEB's JavaScript API (SafeExamBrowser.security), which are the same hashes
 * computed over the *page* URL. Those values belong to the URL they were
 * calculated for, so we keep the URL next to them and refresh both through
 * SafeExamBrowser.security.updateKeys() after client-side navigation.
 */

type SebSecurityApi = {
  configKey?: string;
  browserExamKey?: string;
  updateKeys?: (callback: () => void) => void;
};

type SebWindow = Window & {
  SafeExamBrowser?: { version?: string; security?: SebSecurityApi };
};

export const SEB_DOWNLOAD_URL = "https://safeexambrowser.org/download_en.html";

type CachedKeys = { url: string; configKey?: string; browserExamKey?: string };

let cached: CachedKeys | null = null;

function sebWindow(): SebWindow | null {
  return typeof window === "undefined" ? null : (window as SebWindow);
}

function currentUrl(): string {
  return window.location.href.split("#")[0];
}

/** True when the page runs inside Safe Exam Browser. */
export function isInSeb(): boolean {
  const w = sebWindow();
  if (!w) return false;
  return Boolean(w.SafeExamBrowser) || /\bSEB\//i.test(navigator.userAgent);
}

function readKeys(): CachedKeys | null {
  const security = sebWindow()?.SafeExamBrowser?.security;
  if (!security?.configKey && !security?.browserExamKey) return null;
  return {
    url: currentUrl(),
    configKey: security.configKey,
    browserExamKey: security.browserExamKey,
  };
}

/** Recomputes the JS keys for the current URL (call after route changes). */
export function refreshSebKeys(): Promise<void> {
  const security = sebWindow()?.SafeExamBrowser?.security;
  if (!security) return Promise.resolve();
  if (!security.updateKeys) {
    // Older SEB: keys stay tied to the URL the page was first loaded with.
    cached ??= readKeys();
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    const done = () => {
      cached = readKeys();
      resolve();
    };
    try {
      security.updateKeys?.(done);
    } catch {
      done();
    }
    // Never block a request for long if SEB doesn't call back.
    setTimeout(resolve, 1500);
  });
}

/** Extra headers for the backend's JavaScript-key fallback. */
export function sebJsHeaders(): Record<string, string> {
  if (!sebWindow()?.SafeExamBrowser?.security) return {};
  cached ??= readKeys();
  if (!cached) return {};
  const headers: Record<string, string> = { "X-SEB-Page-Url": cached.url };
  if (cached.configKey) headers["X-SEB-JS-Config-Key-Hash"] = cached.configKey;
  if (cached.browserExamKey) {
    headers["X-SEB-JS-Browser-Exam-Key-Hash"] = cached.browserExamKey;
  }
  return headers;
}

// ---- per-attempt SEB pass
//
// The key hashes above belong to one page URL and can go stale when the app
// changes pages without a reload. After a request passes the server's real
// SEB check, the server returns a signed pass for that attempt; we keep it in
// this browser tab and send it with the attempt's later requests.

const ATTEMPT_PASS_PREFIX = "seb-attempt-pass:";
const ATTEMPT_URL = /\/student\/exam-attempts\/([0-9a-f-]{36})(?:[/?]|$)/i;

export function rememberSebAttemptPass(attemptId: string, pass?: string) {
  if (!pass || typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(ATTEMPT_PASS_PREFIX + attemptId, pass);
  } catch {
    // Storage unavailable: requests fall back to the key hashes.
  }
}

/** X-SEB-Attempt-Token for requests about an attempt we hold a pass for. */
export function sebAttemptHeaders(url: string | undefined): Record<string, string> {
  if (!url || typeof window === "undefined") return {};
  const attemptId = ATTEMPT_URL.exec(url)?.[1];
  if (!attemptId) return {};
  try {
    const pass = window.sessionStorage.getItem(ATTEMPT_PASS_PREFIX + attemptId);
    return pass ? { "X-SEB-Attempt-Token": pass } : {};
  } catch {
    return {};
  }
}
