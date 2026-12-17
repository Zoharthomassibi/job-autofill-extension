chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type === "START_AUTOMATION") {
    startAutomation(msg.settings).catch(err => sendResponse({ error: err.message }));
    sendResponse({ ok: true });
    return true;
  }
  if (msg.type === "STOP_AUTOMATION") {
    stopAutomation();
    sendResponse({ ok: true });
    return true;
  }
});

let activeTabId = null;
let automationTimer = null;

async function startAutomation(settings) {
  const urls = [];

  if (settings.sites.linkedin) {
    const q = encodeURIComponent(settings.role);
    const loc = encodeURIComponent(settings.location);
    urls.push({
      site: "linkedin",
      url: `https://www.linkedin.com/jobs/search/?keywords=${q}&location=${loc}&f_AL=true`
    });
  }
  if (settings.sites.naukri) {
    const q = encodeURIComponent(settings.role);
    urls.push({
      site: "naukri",
      url: `https://www.naukri.com/${q}-jobs?k=${q}`
    });
  }
  if (settings.sites.indeed) {
    const q = encodeURIComponent(settings.role);
    const loc = encodeURIComponent(settings.location);
    urls.push({
      site: "indeed",
      url: `https://in.indeed.com/jobs?q=${q}&l=${loc}`
    });
  }

  for (const target of urls) {
    const { running } = await chrome.storage.local.get("running");
    if (!running) return;

    await openTab(target.url);
    await waitForTabLoad(activeTabId);
    await sleep(2500);

    await chrome.tabs.sendMessage(activeTabId, {
      type: "RUN_SITE_AUTOMATION",
      site: target.site,
      settings
    }).catch(() => {});

    await sleep(settings.max * settings.delay * 1000 + 5000);
  }

  await chrome.storage.local.set({ running: false });
}

async function stopAutomation() {
  if (activeTabId) {
    await chrome.tabs.sendMessage(activeTabId, { type: "STOP_SITE_AUTOMATION" }).catch(() => {});
  }
  if (automationTimer) clearTimeout(automationTimer);
}

function openTab(url) {
  return new Promise((resolve) => {
    chrome.tabs.create({ url, active: true }, (tab) => {
      activeTabId = tab.id;
      resolve(tab);
    });
  });
}

function waitForTabLoad(tabId) {
  return new Promise((resolve) => {
    function listener(updatedTabId, info) {
      if (updatedTabId === tabId && info.status === "complete") {
        chrome.tabs.onUpdated.removeListener(listener);
        resolve();
      }
    }
    chrome.tabs.onUpdated.addListener(listener);
  });
}

function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}
