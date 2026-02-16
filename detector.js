(() => {
  const rules = window.AIContentRules;

  if (!rules) {
    // Defensive guard in case script ordering changes unexpectedly.
    window.AIContentDetector = {
      scoreText: () => 0,
      scoreImage: () => 0,
      scoreElement: () => 0
    };
    return;
  }

  function normalizeText(input) {
    return (input || "").toLowerCase();
  }

  function countOccurrences(haystack, needle) {
    if (!needle) {
      return 0;
    }

    let count = 0;
    let index = 0;

    while (true) {
      index = haystack.indexOf(needle, index);
      if (index === -1) {
        break;
      }
      count += 1;
      index += needle.length;
    }

    return count;
  }

  // Scores text using keyword occurrences + regex hit signals.
  function scoreText(text) {
    const normalized = normalizeText(text);

    if (!normalized.trim()) {
      return 0;
    }

    let score = 0;

    for (const keyword of rules.textKeywords) {
      const hits = countOccurrences(normalized, keyword);
      if (hits > 0) {
        score += Math.min(20, hits * 8);
      }
    }

    for (const pattern of rules.textPatterns) {
      if (pattern.test(normalized)) {
        score += 12;
      }
    }

    return Math.min(score, 100);
  }

  function extractHostname(url) {
    try {
      return new URL(url, window.location.href).hostname.toLowerCase();
    } catch {
      return "";
    }
  }

  function hostnameMatches(hostname, knownDomain) {
    return hostname === knownDomain || hostname.endsWith(`.${knownDomain}`);
  }

  // Scores an image based on domain + metadata hints around AI tooling.
  function scoreImage(imgElement) {
    if (!imgElement) {
      return 0;
    }

    const srcCandidates = [
      imgElement.currentSrc,
      imgElement.src,
      imgElement.getAttribute("data-src"),
      imgElement.getAttribute("data-original")
    ].filter(Boolean);

    let score = 0;

    for (const src of srcCandidates) {
      const hostname = extractHostname(src);
      if (!hostname) {
        continue;
      }

      for (const domain of rules.aiImageDomains) {
        if (hostnameMatches(hostname, domain)) {
          score += 40;
          break;
        }
      }
    }

    const metaText = normalizeText([
      imgElement.alt,
      imgElement.title,
      imgElement.getAttribute("aria-label"),
      imgElement.getAttribute("data-caption")
    ].filter(Boolean).join(" "));

    if (metaText) {
      score += Math.floor(scoreText(metaText) * 0.6);
    }

    return Math.min(score, 100);
  }

  // Scores a container by looking at its text and image descendants.
  function scoreElement(element) {
    if (!element) {
      return 0;
    }

    const text = (element.innerText || "").slice(0, 5000);
    let score = scoreText(text);

    const images = element.querySelectorAll("img");
    for (const img of images) {
      score += scoreImage(img);
      if (score >= 100) {
        return 100;
      }
    }

    return Math.min(score, 100);
  }

  window.AIContentDetector = {
    scoreText,
    scoreImage,
    scoreElement
  };
})();
