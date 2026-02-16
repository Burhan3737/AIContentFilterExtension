(() => {
  const DEFAULT_SETTINGS = {
    enabled: true,
    mode: "blur",
    threshold: 35
  };

  const enabledToggle = document.getElementById("enabledToggle");
  const modeSelect = document.getElementById("modeSelect");
  const sensitivityRange = document.getElementById("sensitivityRange");
  const sensitivityValue = document.getElementById("sensitivityValue");

  function thresholdToLabel(value) {
    const v = Number(value);

    if (v <= 20) return "Low sensitivity (only strong AI signals).";
    if (v <= 50) return "Balanced sensitivity.";
    if (v <= 75) return "High sensitivity.";
    return "Very high sensitivity (more aggressive filtering).";
  }

  function updateSensitivityText() {
    const threshold = Number(sensitivityRange.value);
    sensitivityValue.textContent = `Threshold: ${threshold}/100 - ${thresholdToLabel(threshold)}`;
  }

  function saveSettings() {
    const settings = {
      enabled: Boolean(enabledToggle.checked),
      mode: modeSelect.value,
      threshold: Number(sensitivityRange.value)
    };

    chrome.storage.sync.set(settings);
    updateSensitivityText();
  }

  function applySettings(settings) {
    enabledToggle.checked = Boolean(settings.enabled);
    modeSelect.value = settings.mode;
    sensitivityRange.value = String(Number(settings.threshold));
    updateSensitivityText();
  }

  function init() {
    chrome.storage.sync.get(DEFAULT_SETTINGS, (stored) => {
      applySettings(stored);
    });

    enabledToggle.addEventListener("change", saveSettings);
    modeSelect.addEventListener("change", saveSettings);
    sensitivityRange.addEventListener("input", saveSettings);
  }

  init();
})();
