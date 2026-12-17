let stopRequested = false;
let count = 0;

// Resume after page reload if automation is still running
(async () => {
  const data = await chrome.storage.local.get(["running", "count", "settings"]);
  if (data.running && data.settings) {
    count = data.count || 0;
    runSiteAutomation(data.settings.activeSite || "linkedin", data.settings).catch(console.error);
  }
})();

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

async function runSiteAutomation(site, settings) {
  const delay = Math.max(800, (settings.delay || 2) * 1000);
  const max = settings.max || 10;

  if (site === "linkedin") await runLinkedIn(max, delay);
  else if (site === "naukri") await runNaukri(max, delay);
  else if (site === "indeed") await runIndeed(max, delay);
}

async function runLinkedIn(max, delay) {
  await sleep(2000);

  const appliedJobIds = new Set();

  while (count < max && !stopRequested) {
    // Find all job cards in the left list
    const jobCards = Array.from(document.querySelectorAll(
      'li.jobs-search-results__list-item, li[data-occludable-job-id]'
    ));

    // Find the first job card not yet applied to
    const nextCard = jobCards.find(card => {
      const id = card.getAttribute('data-occludable-job-id') ||
                 card.querySelector('[data-job-id]')?.getAttribute('data-job-id');
      return id && !appliedJobIds.has(id);
    });

    if (!nextCard) {
      // Scroll the list to load more and retry
      const list = document.querySelector('.jobs-search-results-list');
      if (list) {
        list.scrollTop += 800;
        await sleep(1500);
        continue;
      }
      break;
    }

    const jobId = nextCard.getAttribute('data-occludable-job-id') ||
                  nextCard.querySelector('[data-job-id]')?.getAttribute('data-job-id');

    // Click the job card to load its details on the right
    nextCard.click();
    await sleep(2000);

    // Now find Easy Apply on the right panel
    const easyApply = Array.from(document.querySelectorAll('button'))
      .find(b => /easy apply/i.test(b.textContent || '') && !b.disabled && b.offsetParent !== null);

    if (!easyApply) {
      appliedJobIds.add(jobId);
      continue;
    }

    easyApply.click();
    await sleep(delay);

    // Handle the modal
    const modal = document.querySelector('[role="dialog"]');
    if (modal) {
      // Click Next / Review if present
      let next = Array.from(modal.querySelectorAll('button'))
        .find(b => /next|review/i.test(b.textContent || ''));
      if (next) {
        next.click();
        await sleep(delay);
      }

      // Click Submit
      const submit = modal.querySelector('button[aria-label="Submit application"]') ||
                     Array.from(modal.querySelectorAll('button'))
                       .find(b => /submit application/i.test(b.textContent || ''));
      if (submit) {
        submit.click();
        await sleep(delay + 500);
      }

      // Close modal
      const close = modal.querySelector('button[aria-label="Dismiss"]') ||
                    modal.querySelector('button[aria-label="Close"]');
      if (close) {
        close.click();
        await sleep(800);
      }
    }

    appliedJobIds.add(jobId);
    count++;
    await chrome.storage.local.set({ count });
  }
}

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
