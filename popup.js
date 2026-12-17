const $ = (id) => document.getElementById(id);

function setStatus(msg) {
  $("status").textContent = msg;
}

async function saveSettings() {
  const settings = {
    role: $("role").value.trim(),
    location: $("location").value.trim(),
    max: parseInt($("max").value) || 10,
    delay: parseInt($("delay").value) || 3,
    sites: {
      linkedin: $("site-linkedin").checked,
      naukri: $("site-naukri").checked,
      indeed: $("site-indeed").checked
    }
  };
  await chrome.storage.local.set({ settings });
  return settings;
}

async function loadSettings() {
  const { settings } = await chrome.storage.local.get("settings");
  if (!settings) return;
  $("role").value = settings.role || "python developer";
  $("location").value = settings.location || "India";
  $("max").value = settings.max || 10;
  $("delay").value = settings.delay || 3;
  if (settings.sites) {
    $("site-linkedin").checked = settings.sites.linkedin !== false;
    $("site-naukri").checked = settings.sites.naukri !== false;
    $("site-indeed").checked = settings.sites.indeed !== false;
  }
}

$("start-btn").addEventListener("click", async () => {
  const settings = await saveSettings();
  const anySite = Object.values(settings.sites).some(Boolean);
  if (!anySite) {
    setStatus("Select at least one site.");
    return;
  }
  if (!settings.role) {
    setStatus("Enter a job role.");
    return;
  }

  $("start-btn").disabled = true;
  $("stop-btn").disabled = false;
  setStatus("Starting automation…");

  await chrome.storage.local.set({ running: true });

  try {
    const response = await chrome.runtime.sendMessage({
      type: "START_AUTOMATION",
      settings
    });
    if (response && response.error) {
      setStatus("Error: " + response.error);
      $("start-btn").disabled = false;
      $("stop-btn").disabled = true;
    } else {
      setStatus("Running. Keep the job tab open and logged in.");
    }
  } catch (e) {
    setStatus("Error: " + e.message);
    $("start-btn").disabled = false;
    $("stop-btn").disabled = true;
  }
});

$("stop-btn").addEventListener("click", async () => {
  await chrome.storage.local.set({ running: false });
  await chrome.runtime.sendMessage({ type: "STOP_AUTOMATION" });
  setStatus("Stopped.");
  $("start-btn").disabled = false;
  $("stop-btn").disabled = true;
});

loadSettings();
