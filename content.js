const DEFAULT_SETTINGS = {
  enabledHosts: {},
  blockWindowOpen: true,
  blockTargetBlank: true,
  cleanOverlays: true,
  restoreScroll: true
};

let currentSettings = { ...DEFAULT_SETTINGS };
let guardInjected = false;
let overlayObserver = null;
let cleanupTimer = null;

const hostname = window.location.hostname;

function isHttpPage() {
  return window.location.protocol === "http:" || window.location.protocol === "https:";
}

function getSettings() {
  return chrome.storage.local.get(DEFAULT_SETTINGS).then((settings) => ({
    ...DEFAULT_SETTINGS,
    ...settings,
    enabledHosts: settings.enabledHosts || {}
  }));
}

function isEnabledForHost(settings) {
  return Boolean(settings.enabledHosts[hostname]);
}

function postGuardConfig(enabled) {
  window.postMessage(
    {
      source: "popup-cleaner",
      type: "config",
      enabled,
      blockWindowOpen: currentSettings.blockWindowOpen,
      blockTargetBlank: currentSettings.blockTargetBlank
    },
    window.location.origin
  );
}

function injectGuard() {
  if (guardInjected || !isHttpPage()) return;

  const script = document.createElement("script");
  script.src = chrome.runtime.getURL("page-guard.js");
  script.onload = () => script.remove();
  (document.documentElement || document.head).appendChild(script);
  guardInjected = true;
}

function looksLikeBlockingOverlay(element) {
  if (!(element instanceof HTMLElement)) return false;

  const style = window.getComputedStyle(element);
  const rect = element.getBoundingClientRect();
  const viewportArea = window.innerWidth * window.innerHeight;
  const elementArea = rect.width * rect.height;
  const classAndId = `${element.id} ${element.className}`.toLowerCase();

  if (style.display === "none" || style.visibility === "hidden" || style.opacity === "0") {
    return false;
  }

  const isLargeFixedLayer =
    (style.position === "fixed" || style.position === "sticky") &&
    elementArea > viewportArea * 0.35 &&
    rect.width > window.innerWidth * 0.5 &&
    rect.height > window.innerHeight * 0.3;

  const hasOverlayName =
    classAndId.includes("overlay") ||
    classAndId.includes("modal") ||
    classAndId.includes("popup") ||
    classAndId.includes("interstitial") ||
    classAndId.includes("advert");

  const highZIndex = Number.parseInt(style.zIndex, 10) >= 1000;
  const blocksPointer = style.pointerEvents !== "none";

  return isLargeFixedLayer && blocksPointer && (hasOverlayName || highZIndex);
}

function removeBlockingOverlays() {
  if (!isEnabledForHost(currentSettings) || !currentSettings.cleanOverlays) return;

  for (const element of document.body?.querySelectorAll("body *") || []) {
    if (looksLikeBlockingOverlay(element)) {
      element.remove();
    }
  }

  if (currentSettings.restoreScroll) {
    document.documentElement.style.overflow = "";
    document.body.style.overflow = "";
    document.body.style.position = "";
  }
}

function startOverlayCleanup() {
  if (!document.body || overlayObserver) return;

  removeBlockingOverlays();
  overlayObserver = new MutationObserver(() => {
    window.clearTimeout(cleanupTimer);
    cleanupTimer = window.setTimeout(removeBlockingOverlays, 100);
  });
  overlayObserver.observe(document.body, { childList: true, subtree: true, attributes: true });
}

function stopOverlayCleanup() {
  overlayObserver?.disconnect();
  overlayObserver = null;
  window.clearTimeout(cleanupTimer);
  cleanupTimer = null;
}

function applySettings(settings) {
  currentSettings = settings;
  const enabled = isEnabledForHost(settings);

  if (enabled) {
    injectGuard();
    postGuardConfig(true);

    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", startOverlayCleanup, { once: true });
    } else {
      startOverlayCleanup();
    }
  } else {
    postGuardConfig(false);
    stopOverlayCleanup();
  }
}

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== "local") return;
  getSettings().then(applySettings);
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type !== "refresh-popup-cleaner") return false;

  getSettings()
    .then((settings) => {
      applySettings(settings);
      sendResponse({ ok: true, enabled: isEnabledForHost(settings) });
    })
    .catch((error) => sendResponse({ ok: false, error: error.message }));

  return true;
});

getSettings().then(applySettings);
