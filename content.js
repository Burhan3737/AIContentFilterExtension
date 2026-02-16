(() => {
  const DEFAULT_SETTINGS = {
    enabled: true,
    mode: "blur",
    threshold: 35
  };

  const FILTER_CLASS_NAMES = [
    "ai-filter-blur",
    "ai-filter-hide",
    "ai-filter-warn"
  ];

  const SELECTOR = [
    "article",
    "section",
    "main",
    "aside",
    "figure",
    "div",
    "p",
    "li",
    "blockquote"
  ].join(",");

  const detector = window.AIContentDetector;
  if (!detector) {
    return;
  }

  let settings = { ...DEFAULT_SETTINGS };
  let observer = null;
  let scanTimer = null;
  const INLINE_WRAPPER_ATTR = "data-ai-inline-wrapper";
  const CONTENT_MARK_ATTR = "data-ai-filter-content";

  function shouldIgnoreElement(element) {
    if (!(element instanceof HTMLElement)) {
      return true;
    }

    if (element.closest("script, style, noscript, svg, canvas, textarea, input")) {
      return true;
    }

    if (element.id === "ai-filter-warning-banner") {
      return true;
    }

    const textLength = (element.innerText || "").trim().length;
    const imageCount = element.querySelectorAll("img").length;

    // Skip tiny nodes to reduce noise and improve performance.
    return textLength < 40 && imageCount === 0;
  }

  function clearFilterClasses(element) {
    element.classList.remove(...FILTER_CLASS_NAMES);
    element.removeAttribute("data-ai-score");
  }

  function unwrapInlineWrapper(wrapper) {
    const parent = wrapper.parentNode;
    if (!parent) {
      return;
    }

    while (wrapper.firstChild) {
      parent.insertBefore(wrapper.firstChild, wrapper);
    }
    parent.removeChild(wrapper);
  }

  function clearAllFiltering() {
    document
      .querySelectorAll(`.${FILTER_CLASS_NAMES.join(",.")}`)
      .forEach((el) => clearFilterClasses(el));

    document
      .querySelectorAll(`[${INLINE_WRAPPER_ATTR}="1"]`)
      .forEach((wrapper) => unwrapInlineWrapper(wrapper));

    document
      .querySelectorAll(`[${CONTENT_MARK_ATTR}="1"]`)
      .forEach((el) => el.removeAttribute(CONTENT_MARK_ATTR));
  }

  function applyModeToNode(element, score) {
    clearFilterClasses(element);
    element.setAttribute("data-ai-score", String(score));
    element.setAttribute(CONTENT_MARK_ATTR, "1");

    if (settings.mode === "hide") {
      element.classList.add("ai-filter-hide");
      return;
    }

    if (settings.mode === "warn") {
      element.classList.add("ai-filter-warn");
      return;
    }

    element.classList.add("ai-filter-blur");
  }

  function wrapTextNode(textNode) {
    if (!textNode.parentNode || !textNode.textContent) {
      return null;
    }

    if (
      textNode.parentNode instanceof HTMLElement &&
      textNode.parentNode.getAttribute(INLINE_WRAPPER_ATTR) === "1"
    ) {
      return textNode.parentNode;
    }

    const wrapper = document.createElement("span");
    wrapper.setAttribute(INLINE_WRAPPER_ATTR, "1");
    textNode.parentNode.insertBefore(wrapper, textNode);
    wrapper.appendChild(textNode);
    return wrapper;
  }

  function applyToMatchedContent(container) {
    // Apply filtering to child content, not the container itself.
    const contentNodes = container.querySelectorAll(
      "p, li, blockquote, figcaption, span, h1, h2, h3, h4, h5, h6, img"
    );

    for (const node of contentNodes) {
      if (node.tagName === "IMG") {
        const imageScore = detector.scoreImage(node);
        if (imageScore >= settings.threshold) {
          applyModeToNode(node, imageScore);
        }
        continue;
      }

      const text = (node.innerText || "").trim();
      if (!text) {
        continue;
      }

      const textScore = detector.scoreText(text);
      if (textScore >= settings.threshold) {
        applyModeToNode(node, textScore);
      }
    }

    const directTextNodes = Array.from(container.childNodes).filter((node) => {
      if (node.nodeType !== Node.TEXT_NODE || !node.textContent) {
        return false;
      }
      return node.textContent.trim().length > 20;
    });

    for (const textNode of directTextNodes) {
      const textScore = detector.scoreText(textNode.textContent || "");
      if (textScore < settings.threshold) {
        continue;
      }

      const wrapper = wrapTextNode(textNode);
      if (wrapper) {
        applyModeToNode(wrapper, textScore);
      }
    }
  }

  function processElement(element) {
    if (shouldIgnoreElement(element)) {
      return;
    }

    const score = detector.scoreElement(element);
    if (score >= settings.threshold) {
      applyToMatchedContent(element);
    }
  }

  function scanDocument() {
    clearAllFiltering();

    if (!settings.enabled) {
      return;
    }

    const candidates = document.querySelectorAll(SELECTOR);
    for (const element of candidates) {
      processElement(element);
    }
  }

  function scheduleScan() {
    if (scanTimer !== null) {
      clearTimeout(scanTimer);
    }

    // Debounce frequent DOM changes on dynamic feeds.
    scanTimer = window.setTimeout(() => {
      scanDocument();
      scanTimer = null;
    }, 150);
  }

  function startObserver() {
    if (observer) {
      observer.disconnect();
    }

    observer = new MutationObserver((mutations) => {
      if (!settings.enabled) {
        return;
      }

      for (const mutation of mutations) {
        if (mutation.type === "characterData") {
          scheduleScan();
          return;
        }

        if (mutation.type === "childList" && mutation.addedNodes.length > 0) {
          scheduleScan();
          return;
        }

        if (mutation.type === "attributes" && mutation.target instanceof HTMLElement) {
          if (mutation.target.tagName === "IMG") {
            scheduleScan();
            return;
          }
        }
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ["src", "srcset", "data-src", "data-original"]
    });
  }

  function applySettings(newSettings) {
    settings = {
      ...DEFAULT_SETTINGS,
      ...newSettings,
      threshold: Number(newSettings?.threshold ?? DEFAULT_SETTINGS.threshold)
    };

    scanDocument();
  }

  function loadSettingsAndStart() {
    chrome.storage.sync.get(DEFAULT_SETTINGS, (stored) => {
      applySettings(stored);
      startObserver();
    });
  }

  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== "sync") {
      return;
    }

    const next = { ...settings };
    for (const [key, value] of Object.entries(changes)) {
      next[key] = value.newValue;
    }

    applySettings(next);
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", loadSettingsAndStart, { once: true });
  } else {
    loadSettingsAndStart();
  }
})();
