const DEFAULT_SETTINGS = {
  enabledHosts: {},
  blockWindowOpen: true,
  blockTargetBlank: true,
  cleanOverlays: true,
  restoreScroll: true
};

const elements = {
  host: document.querySelector("#host"),
  enabled: document.querySelector("#enabled"),
  blockWindowOpen: document.querySelector("#blockWindowOpen"),
  blockTargetBlank: document.querySelector("#blockTargetBlank"),
  cleanOverlays: document.querySelector("#cleanOverlays"),
  restoreScroll: document.querySelector("#restoreScroll"),
  save: document.querySelector("#save")
};

let activeTab = null;
let activeHost = "";
let settings = { ...DEFAULT_SETTINGS };

async function getActiveTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab;
}

function getHost(tab) {
  if (!tab?.url) return "";

  try {
    const url = new URL(tab.url);
    return url.protocol === "http:" || url.protocol === "https:" ? url.hostname : "";
  } catch {
    return "";
  }
}

function render() {
  elements.host.textContent = activeHost || "This page cannot be configured";
  elements.enabled.checked = Boolean(settings.enabledHosts[activeHost]);
  elements.enabled.disabled = !activeHost;
  elements.blockWindowOpen.checked = settings.blockWindowOpen;
  elements.blockTargetBlank.checked = settings.blockTargetBlank;
  elements.cleanOverlays.checked = settings.cleanOverlays;
  elements.restoreScroll.checked = settings.restoreScroll;
  elements.save.disabled = !activeHost;
}

async function load() {
  activeTab = await getActiveTab();
  activeHost = getHost(activeTab);
  settings = {
    ...DEFAULT_SETTINGS,
    ...(await chrome.storage.local.get(DEFAULT_SETTINGS))
  };
  settings.enabledHosts = settings.enabledHosts || {};
  render();
}

async function notifyActiveTab() {
  if (!activeTab?.id) return;

  try {
    await chrome.tabs.sendMessage(activeTab.id, { type: "refresh-popup-cleaner" });
  } catch {
    // The content script may not be available on browser or extension pages.
  }
}

async function save() {
  const enabledHosts = { ...settings.enabledHosts };

  if (elements.enabled.checked) {
    enabledHosts[activeHost] = true;
  } else {
    delete enabledHosts[activeHost];
  }

  settings = {
    enabledHosts,
    blockWindowOpen: elements.blockWindowOpen.checked,
    blockTargetBlank: elements.blockTargetBlank.checked,
    cleanOverlays: elements.cleanOverlays.checked,
    restoreScroll: elements.restoreScroll.checked
  };

  await chrome.storage.local.set(settings);
  await notifyActiveTab();
  window.close();
}

elements.save.addEventListener("click", save);
load();
