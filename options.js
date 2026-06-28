const DEFAULT_SETTINGS = {
  enabledHosts: {},
  blockWindowOpen: true,
  blockTargetBlank: true,
  cleanOverlays: true,
  restoreScroll: true
};

const form = document.querySelector("#addHostForm");
const input = document.querySelector("#hostInput");
const list = document.querySelector("#hostList");
let settings = { ...DEFAULT_SETTINGS };

function normalizeHost(value) {
  const trimmed = value.trim().toLowerCase();
  if (!trimmed) return "";

  try {
    return new URL(trimmed.includes("://") ? trimmed : `https://${trimmed}`).hostname;
  } catch {
    return "";
  }
}

function render() {
  const hosts = Object.keys(settings.enabledHosts || {}).sort();
  list.textContent = "";

  if (hosts.length === 0) {
    const empty = document.createElement("li");
    empty.className = "empty";
    empty.textContent = "No enabled sites yet.";
    list.appendChild(empty);
    return;
  }

  for (const host of hosts) {
    const item = document.createElement("li");
    const label = document.createElement("span");
    const button = document.createElement("button");

    label.textContent = host;
    button.type = "button";
    button.textContent = "Remove";
    button.addEventListener("click", async () => {
      delete settings.enabledHosts[host];
      await chrome.storage.local.set({ enabledHosts: settings.enabledHosts });
      render();
    });

    item.append(label, button);
    list.appendChild(item);
  }
}

async function load() {
  settings = {
    ...DEFAULT_SETTINGS,
    ...(await chrome.storage.local.get(DEFAULT_SETTINGS))
  };
  settings.enabledHosts = settings.enabledHosts || {};
  render();
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const host = normalizeHost(input.value);
  if (!host) return;

  settings.enabledHosts = {
    ...settings.enabledHosts,
    [host]: true
  };

  await chrome.storage.local.set({ enabledHosts: settings.enabledHosts });
  input.value = "";
  render();
});

load();
