let running = false;
let stopRequested = false;

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type === "RUN_SITE_AUTOMATION") {
    running = true;
    stopRequested = false;
    runSiteAutomation(msg.site, msg.settings).catch(console.error);
    sendResponse({ ok: true });
    return true;
  }
  if (msg.type === "STOP_SITE_AUTOMATION") {
    stopRequested = true;
    running = false;
    sendResponse({ ok: true });
    return true;
  }
});

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

async function runSiteAutomation(site, settings) {
  const delay = settings.delay * 1000;
  const max = settings.max;

  if (site === "linkedin") {
    await runLinkedIn(max, delay);
  } else if (site === "naukri") {
    await runNaukri(max, delay);
  } else if (site === "indeed") {
    await runIndeed(max, delay);
  }
  running = false;
}

async function runLinkedIn(max, delay) {
  let count = 0;
  await sleep(2000);

  while (count < max && !stopRequested) {
    const buttons = Array.from(document.querySelectorAll("button"));
    const easyApply = buttons.find(b =>
      /easy apply/i.test(b.textContent || "") &&
      !b.disabled &&
      b.offsetParent !== null
    );
    if (!easyApply) break;

    easyApply.click();
    await sleep(delay);

    await handleLinkedInModal();
    await sleep(delay);

    count++;
    await scrollJobList();
    await sleep(1500);
  }
}

async function handleLinkedInModal() {
  await sleep(1500);
  const modal = document.querySelector('[role="dialog"]');
  if (!modal) return;

  const submitBtn = modal.querySelector('button[aria-label="Submit application"]');
  if (submitBtn) {
    submitBtn.click();
    await sleep(2000);
  }

  const closeBtn = modal.querySelector('button[aria-label="Dismiss"]');
  if (closeBtn) {
    closeBtn.click();
    await sleep(1000);
  }
}

async function scrollJobList() {
  const list = document.querySelector(".jobs-search-results-list");
  if (list) list.scrollTop += 400;
}

async function runNaukri(max, delay) {
  let count = 0;
  await sleep(2000);

  while (count < max && !stopRequested) {
    const buttons = Array.from(document.querySelectorAll("button, a"));
    const applyBtn = buttons.find(b =>
      /apply/i.test(b.textContent || "") &&
      !b.disabled &&
      b.offsetParent !== null &&
      !/company/i.test(b.textContent || "")
    );
    if (!applyBtn) break;

    applyBtn.click();
    await sleep(delay);
    await handleNaukriModal();
    await sleep(delay);

    count++;
    window.scrollBy(0, 400);
    await sleep(1500);
  }
}

async function handleNaukriModal() {
  await sleep(1500);
  const modal = document.querySelector(".apply-modal, .modal, [role='dialog']");
  if (!modal) return;
  const submitBtn = modal.querySelector("button");
  if (submitBtn) {
    submitBtn.click();
    await sleep(2000);
  }
}

async function runIndeed(max, delay) {
  let count = 0;
  await sleep(2000);

  while (count < max && !stopRequested) {
    const buttons = Array.from(document.querySelectorAll("button"));
    const easyApply = buttons.find(b =>
      /easy apply/i.test(b.textContent || "") &&
      !b.disabled &&
      b.offsetParent !== null
    );
    if (!easyApply) break;

    easyApply.click();
    await sleep(delay);

    await handleIndeedModal();
    await sleep(delay);

    count++;
    window.scrollBy(0, 400);
    await sleep(1500);
  }
}

async function handleIndeedModal() {
  await sleep(1500);
  const modal = document.querySelector('[role="dialog"]');
  if (!modal) return;
  const submitBtn = Array.from(modal.querySelectorAll("button"))
    .find(b => /submit/i.test(b.textContent || ""));
  if (submitBtn) {
    submitBtn.click();
    await sleep(2000);
  }
}
