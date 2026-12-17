async function startAutomation(settings) {
  const urls = [];
  if (settings.sites.linkedin) {
    const q = encodeURIComponent(settings.role);
    const loc = encodeURIComponent(settings.location);
    urls.push({ site: "linkedin", url: `https://www.linkedin.com/jobs/search/?keywords=${q}&location=${loc}&f_AL=true` });
  }
  if (settings.sites.naukri) {
    const q = encodeURIComponent(settings.role);
    urls.push({ site: "naukri", url: `https://www.naukri.com/${q}-jobs?k=${q}` });
  }
  if (settings.sites.indeed) {
    const q = encodeURIComponent(settings.role);
    const loc = encodeURIComponent(settings.location);
    urls.push({ site: "indeed", url: `https://in.indeed.com/jobs?q=${q}&l=${loc}` });
  }

  for (const target of urls) {
    const { running } = await chrome.storage.local.get("running");
    if (!running) return;

    const tab = await openTab(target.url);
    await waitForTabLoad(tab.id);
    await sleep(2000);

    await chrome.tabs.sendMessage(tab.id, {
      type: "RUN_SITE_AUTOMATION",
      site: target.site,
      settings
    }).catch(() => {});

    // Wait for the content script to finish (approximate)
    await sleep(settings.max * (settings.delay + 2) * 1000 + 5000);
  }

  await chrome.storage.local.set({ running: true, count: 0, activeSite: target.site });
}
