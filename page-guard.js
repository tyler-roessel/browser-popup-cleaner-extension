(() => {
  if (window.__popupCleanerInstalled) return;
  window.__popupCleanerInstalled = true;

  const originalOpen = window.open.bind(window);
  const config = {
    enabled: false,
    blockWindowOpen: true,
    blockTargetBlank: true
  };

  function shouldBlockUrl(url) {
    if (!config.enabled) return false;
    if (!url) return true;

    try {
      const parsed = new URL(url, window.location.href);
      return parsed.origin !== window.location.origin;
    } catch {
      return true;
    }
  }

  window.open = function popupCleanerOpen(url, target, features) {
    if (config.blockWindowOpen && shouldBlockUrl(url)) {
      return null;
    }

    return originalOpen(url, target, features);
  };

  document.addEventListener(
    "click",
    (event) => {
      if (!config.enabled || !config.blockTargetBlank) return;

      const link = event.target?.closest?.("a[href]");
      if (!link) return;

      const opensNewContext =
        link.target === "_blank" ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey;

      if (!opensNewContext) return;

      const href = link.getAttribute("href");
      if (!shouldBlockUrl(href)) return;

      event.preventDefault();
      event.stopImmediatePropagation();
    },
    true
  );

  window.addEventListener("message", (event) => {
    if (event.source !== window || event.data?.source !== "popup-cleaner") return;

    if (event.data.type === "config") {
      config.enabled = Boolean(event.data.enabled);
      config.blockWindowOpen = Boolean(event.data.blockWindowOpen);
      config.blockTargetBlank = Boolean(event.data.blockTargetBlank);
    }
  });
})();
