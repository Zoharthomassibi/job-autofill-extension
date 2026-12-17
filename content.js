let stopRequested = false;
let count = 0;

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type === "RUN_SITE_AUTOMATION") {
    stopRequested = false;
    count = 0;
    runSiteAutomation(msg.site, msg.settings).catch(console.error);
    sendResponse({ ok: true });
    return true;
  }
  if (msg.type === "STOP_SITE_AUTOMATION") {
    stopRequested = true;
    sendResponse({ ok: true });
    return true;
  }
});

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

async function runSiteAutomation(site, settings) {
  const delay = Math.max(800, (settings.delay || 2) * 1000);
  const max = settings.max || 10;

  if (site === "linkedin") await runLinkedIn(max, delay);
  else if (site === "naukri") await runNaukri(max, delay);
  else if (site === "indeed") await runIndeed(max, delay);
}

async function runLinkedIn(max, delay) {
  await sleep(1500);

  while (count < max && !stopRequested) {
    // Find Easy Apply buttons on the left panel
    const buttons = Array.from(document.querySelectorAll("button"))
      .filter(b => /easy apply/i.test(b.textContent || "") && !b.disabled && b.offsetParent !== null);

    if (!buttons.length) {
      // Scroll the job list to load more
      const list = document.querySelector(".jobs-search-results-list");
      if (list) {
        list.scrollTop += 600;
        await sleep(1200);
        continue;
      }
      break;
    }

    const btn = buttons[0];
    btn.click();
    await sleep(delay);

    // Handle modal
    const modal = document.querySelector('[role="dialog"]');
    if (modal) {
      const submit = modal.querySelector('button[aria-label="Submit application"]');
      if (submit) {
        submit.click();
        await sleep(delay);
      } else {
        // Some modals need Next/Review clicks first
        const next = Array.from(modal.querySelectorAll("button"))
          .find(b => /next|review/i.test(b.textContent || ""));
        if (next) {
          next.click();
          await sleep(delay);
          const submit2 = modal.querySelector('button[aria-label="Submit application"]');
          if (submit2) {
            submit2.click();
            await sleep(delay);
          }
        }
      }
      const close = modal.querySelector('button[aria-label="Dismiss"]');
      if (close) close.click();
      await sleep(800);
    }

    count++;

    // Move to next job: scroll list further
    const list = document.querySelector(".jobs-search-results-list");
    if (list) list.scrollTop += 600;
    await sleep(1000);
  }
}

async function runNaukri(max, delay) {
  await sleep(1500);

  while (count < max && !stopRequested) {
    const applyBtn = Array.from(document.querySelectorAll("button, a"))
      .find(b => /apply/i.test(b.textContent || "") && !b.disabled && b.offsetParent !== null && !/company/i.test(b.textContent || ""));

    if (!applyBtn) {
      window.scrollBy(0, 800);
      await sleep(1500);
      if (window.scrollY + window.innerHeight >= document.body.scrollHeight) break;
      continue;
    }

    applyBtn.click();
    await sleep(delay);

    // Handle modal if present
    const modal = document.querySelector(".apply-modal, .modal, [role='dialog']");
    if (modal) {
      const submit = modal.querySelector("button");
      if (submit) {
        submit.click();
        await sleep(delay);
      }
    }

    count++;
    window.scrollBy(0, 600);
    await sleep(1000);
  }
}

async function runIndeed(max, delay) {
  await sleep(1500);

  while (count < max && !stopRequested) {
    const easyApply = Array.from(document.querySelectorAll("button"))
      .find(b => /easy apply/i.test(b.textContent || "") && !b.disabled && b.offsetParent !== null);

    if (!easyApply) {
      window.scrollBy(0, 800);
      await sleep(1500);
      if (window.scrollY + window.innerHeight >= document.body.scrollHeight) break;
      continue;
    }

    easyApply.click();
    await sleep(delay);

    const modal = document.querySelector('[role="dialog"]');
    if (modal) {
      const submit = Array.from(modal.querySelectorAll("button"))
        .find(b => /submit/i.test(b.textContent || ""));
      if (submit) {
        submit.click();
        await sleep(delay);
      }
    }

    count++;
    window.scrollBy(0, 600);
    await sleep(1000);
  }
}
