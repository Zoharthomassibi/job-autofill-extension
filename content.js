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
  const delay = Math.max(1200, (settings.delay || 2) * 1000);
  const max = settings.max || 10;

  if (site === "linkedin") await openLinkedInJobs(max);
  else if (site === "naukri") await runNaukri(max, delay);
  else if (site === "indeed") await runIndeed(max, delay);
}

// ================= LINKEDIN: open jobs in new tabs =================
async function openLinkedInJobs(max) {
  await sleep(2500);

  const jobCards = Array.from(document.querySelectorAll(
    'li.jobs-search-results__list-item, li[data-occludable-job-id]'
  ));

  if (!jobCards.length) {
    console.warn("[JobHunter] No LinkedIn job cards found. Selectors may need updating.");
    return;
  }

  let opened = 0;
  const seen = new Set();

  for (const card of jobCards) {
    if (opened >= max || stopRequested) break;

    const link = card.querySelector('a[href*="/jobs/view/"]');
    if (!link) continue;

    const url = link.href.split("?")[0];
    if (seen.has(url)) continue;
    seen.add(url);

    chrome.runtime.sendMessage({ type: "OPEN_JOB_TAB", url });
    opened++;
    await sleep(600);
  }

  console.log(`[JobHunter] Opened ${opened} LinkedIn job tabs`);
}

// ================= NAUKRI: auto-apply =================
async function runNaukri(max, delay) {
  await sleep(2500);
  const appliedJobIds = new Set();

  while (count < max && !stopRequested) {
    const cards = Array.from(document.querySelectorAll(
      '.jobTuple, .cust-job-tuple, article.jobTuple'
    ));

    const nextCard = cards.find(card => {
      const id = card.getAttribute('data-job-id') || card.querySelector('a[href*="/job-listings-"]')?.href;
      return id && !appliedJobIds.has(id);
    });

    if (!nextCard) {
      window.scrollBy(0, 800);
      await sleep(1500);
      if (window.scrollY + window.innerHeight >= document.body.scrollHeight) break;
      continue;
    }

    const jobId = nextCard.getAttribute('data-job-id') || nextCard.querySelector('a')?.href;

    const applyBtn = Array.from(nextCard.querySelectorAll('button, a'))
      .find(b => /apply/i.test(b.textContent || "") && !/company/i.test(b.textContent || ""));

    if (!applyBtn) {
      appliedJobIds.add(jobId);
      continue;
    }

    applyBtn.click();
    await sleep(delay);

    // Handle Naukri's apply modal / redirect
    const modal = document.querySelector('.apply-modal, .modal, [role="dialog"], .chatbot-modal');
    if (modal) {
      const submit = modal.querySelector('button');
      if (submit) {
        submit.click();
        await sleep(delay);
      }
    }

    // If Naukri redirects to a new apply page, try clicking apply there
    const applyOnPage = Array.from(document.querySelectorAll('button'))
      .find(b => /apply/i.test(b.textContent || "") && !b.disabled && b.offsetParent !== null);

    if (applyOnPage) {
      applyOnPage.click();
      await sleep(delay);
    }

    appliedJobIds.add(jobId);
    count++;
    await chrome.storage.local.set({ count });
    window.scrollBy(0, 600);
    await sleep(1200);
  }
}

// ================= INDEED: auto-apply =================
async function runIndeed(max, delay) {
  await sleep(2500);
  const appliedJobIds = new Set();

  while (count < max && !stopRequested) {
    const cards = Array.from(document.querySelectorAll(
      'div.job_seen_beacon, li.css-5lfssm, td.resultContent'
    ));

    const nextCard = cards.find(card => {
      const id = card.querySelector('[data-jk]')?.getAttribute('data-jk') ||
                 card.querySelector('a[href*="/viewjob"]')?.href;
      return id && !appliedJobIds.has(id);
    });

    if (!nextCard) {
      window.scrollBy(0, 800);
      await sleep(1500);
      if (window.scrollY + window.innerHeight >= document.body.scrollHeight) break;
      continue;
    }

    const jobId = nextCard.querySelector('[data-jk]')?.getAttribute('data-jk') ||
                  nextCard.querySelector('a')?.href;

    // Click the job card to load the detail pane
    const titleLink = nextCard.querySelector('a[href*="/viewjob"]');
    if (titleLink) {
      titleLink.click();
      await sleep(2000);
    }

    // Find Easy Apply in the detail pane
    const easyApply = Array.from(document.querySelectorAll('button'))
      .find(b => /easy apply/i.test(b.textContent || "") && !b.disabled && b.offsetParent !== null);

    if (!easyApply) {
      appliedJobIds.add(jobId);
      continue;
    }

    easyApply.click();
    await sleep(delay);

    // Handle Indeed's multi-step modal
    let steps = 0;
    while (steps < 6) {
      const modal = document.querySelector('[role="dialog"]');
      if (!modal) break;

      const submit = modal.querySelector('button[type="submit"]') ||
                     Array.from(modal.querySelectorAll('button'))
                       .find(b => /submit|apply/i.test(b.textContent || "") && !b.disabled);

      const next = Array.from(modal.querySelectorAll('button'))
        .find(b => /next|continue/i.test(b.textContent || "") && !b.disabled);

      if (submit && /submit/i.test(submit.textContent || "")) {
        submit.click();
        await sleep(delay);
        break;
      } else if (next) {
        next.click();
        await sleep(delay);
      } else if (submit) {
        submit.click();
        await sleep(delay);
        break;
      } else {
        break;
      }
      steps++;
    }

    // Close any remaining modal
    const close = document.querySelector('[role="dialog"] button[aria-label*="close" i]') ||
                  document.querySelector('[role="dialog"] button[aria-label*="dismiss" i]');
    if (close) {
      close.click();
      await sleep(800);
    }

    appliedJobIds.add(jobId);
    count++;
    await chrome.storage.local.set({ count });
    await sleep(1000);
  }
}
