(() => {
  "use strict";

  window.ExternalXhtmlProcessor = function (sourceBody, viewerCssText) {
    if (!(sourceBody instanceof Element)) {
      throw new TypeError("전달받은 본문 DOM이 올바르지 않아.");
    }
    if (typeof viewerCssText !== "string" || !viewerCssText.trim()) {
      throw new TypeError("뷰어 CSS 원문이 전달되지 않았어.");
    }

    const temporaryStyle = document.createElement("style");
    temporaryStyle.textContent = viewerCssText;
    document.head.appendChild(temporaryStyle);

    let hasContainerFontSize = false;
    let hasContainerLineHeight = false;
    let hasGlobalFontFamily = false;

    const inspectRules = rules => {
      for (const rule of rules) {
        if (rule.cssRules) inspectRules(rule.cssRules);
        if (!rule.selectorText || !rule.style) continue;

        const selectors = rule.selectorText.split(",").map(value => value.trim());
        if (selectors.includes(".DC1CN")) {
          hasContainerFontSize ||= rule.style.getPropertyValue("font-size") !== "";
          hasContainerLineHeight ||= rule.style.getPropertyValue("line-height") !== "";
        }
        if (selectors.includes("*")) {
          hasGlobalFontFamily ||= rule.style.getPropertyValue("font-family") !== "";
        }
      }
    };

    try {
      inspectRules(temporaryStyle.sheet.cssRules);
    } finally {
      temporaryStyle.remove();
    }

    if (!hasContainerFontSize && !hasContainerLineHeight && !hasGlobalFontFamily) {
      throw new Error("전달된 CSS에서 뷰어 표시 규칙을 확인하지 못했어.");
    }

    const clone = sourceBody.cloneNode(true);
    let removedFontSizeCount = 0;
    let removedLineHeightCount = 0;
    const elements = [clone, ...clone.querySelectorAll("*")];

    elements.forEach(element => {
      if (hasContainerFontSize &&
          element.hasAttribute("data-original-font-size") &&
          element.style.getPropertyValue("font-size")) {
        element.style.removeProperty("font-size");
        removedFontSizeCount++;
      }

      if (hasContainerLineHeight &&
          element.hasAttribute("data-original-line-height") &&
          element.style.getPropertyValue("line-height")) {
        element.style.removeProperty("line-height");
        removedLineHeightCount++;
      }

      if (element.hasAttribute("style") && !element.getAttribute("style").trim()) {
        element.removeAttribute("style");
      }
    });

    const title = (document.title || "본문").split("|")[0].trim() || "본문";
    const escapeXml = value => String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&apos;");

    const bodyHtml = [...clone.children]
      .map(element => element.outerHTML)
      .join("\\r\\n");

    const xhtml =
      '<?xml version="1.0" encoding="utf-8"?>\\r\\n' +
      '<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.1//EN"\\r\\n' +
      '  "http://www.w3.org/TR/xhtml11/DTD/xhtml11.dtd">\\r\\n' +
      '<html xmlns="http://www.w3.org/1999/xhtml">\\r\\n' +
      '<head><title>' + escapeXml(title) + '</title></head>\\r\\n' +
      '<body>\\r\\n' + bodyHtml + '\\r\\n</body>\\r\\n' +
      '</html>';

    const filename = title.replace(/[\\\\/:*?"<>|]/g, "_") + ".xhtml";
    const url = URL.createObjectURL(
      new Blob([xhtml], { type: "application/xhtml+xml;charset=utf-8" })
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 3000);

    return {
      success: true,
      paragraphCount: clone.querySelectorAll("p").length,
      elementCount: clone.querySelectorAll("*").length,
      filename,
      viewerCssLength: viewerCssText.length,
      removedFontSizeCount,
      removedLineHeightCount,
      preservedDataAttributes: elements.reduce(
        (count, element) => count + [...element.attributes].filter(attr => attr.name.startsWith("data-")).length,
        0
      )
    };
  };
})();