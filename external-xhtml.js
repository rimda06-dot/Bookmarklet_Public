(() => {
  "use strict";

  window.ExternalXhtmlProcessor = function (sourceBody, viewerCssText, originalCssText) {
    if (!(sourceBody instanceof Element)) {
      throw new TypeError("전달받은 본문 DOM이 올바르지 않아.");
    }
    if (typeof viewerCssText !== "string" || !viewerCssText.trim()) {
      throw new TypeError("뷰어 CSS 원문이 전달되지 않았어.");
    }
    if (typeof originalCssText !== "string" || !originalCssText.trim()) {
      throw new TypeError("원본 CSS 원문이 전달되지 않았어.");
    }

    const readCssRules = cssText => {
      const style = document.createElement("style");
      style.textContent = cssText;
      document.head.appendChild(style);

      try {
        return [...style.sheet.cssRules];
      } catch (error) {
        throw new Error("CSS를 분석하지 못했어: " + error.message);
      } finally {
        style.remove();
      }
    };

    const viewerRules = readCssRules(viewerCssText);
    const originalRules = readCssRules(originalCssText);
    const viewerProperties = new Set();

    const collectViewerProperties = rules => {
      for (const rule of rules) {
        if (rule.cssRules) collectViewerProperties(rule.cssRules);
        if (!rule.style) continue;

        for (let i = 0; i < rule.style.length; i++) {
          viewerProperties.add(rule.style.item(i));
        }
      }
    };

    collectViewerProperties(viewerRules);

    if (!viewerProperties.size) {
      throw new Error("전달된 CSS에서 속성을 확인하지 못했어.");
    }

    const hasOriginalFontSize = element => {
      const inspectRules = rules => {
        for (const rule of rules) {
          if (rule.cssRules) {
            if (rule.type === CSSRule.MEDIA_RULE &&
                !window.matchMedia(rule.conditionText).matches) continue;
            if (inspectRules(rule.cssRules)) return true;
          }

          if (!rule.selectorText || !rule.style ||
              !rule.style.getPropertyValue("font-size")) continue;

          try {
            if (element.matches(rule.selectorText)) return true;
          } catch (error) {
            continue;
          }
        }
        return false;
      };

      return inspectRules(originalRules);
    };

    const clone = sourceBody.cloneNode(true);
    let removedViewerPropertyCount = 0;
    let removedOriginalFontSizeCount = 0;
    let removedDataAttributeCount = 0;
    const elements = [clone, ...clone.querySelectorAll("*")];

    elements.forEach(element => {
      viewerProperties.forEach(property => {
        if (element.style.getPropertyValue(property)) {
          element.style.removeProperty(property);
          removedViewerPropertyCount++;
        }
      });

      if (element.style.getPropertyValue("font-size") &&
          hasOriginalFontSize(element)) {
        element.style.removeProperty("font-size");
        removedOriginalFontSizeCount++;
      }

      [...element.attributes].forEach(attribute => {
        if (attribute.name.startsWith("data-")) {
          element.removeAttribute(attribute.name);
          removedDataAttributeCount++;
        }
      });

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
      .join("\r\n");

    const xhtml =
      '<?xml version="1.0" encoding="utf-8"?>\r\n' +
      '<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.1//EN"\r\n' +
      '  "http://www.w3.org/TR/xhtml11/DTD/xhtml11.dtd">\r\n' +
      '<html xmlns="http://www.w3.org/1999/xhtml">\r\n' +
      '<head><title>' + escapeXml(title) + '</title>' +
      '<style type="text/css">' + escapeXml(originalCssText) + '</style></head>\r\n' +
      '<body>\r\n' + bodyHtml + '\r\n</body>\r\n' +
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
      originalCssLength: originalCssText.length,
      removedFontSizeCount,
      removedLineHeightCount,
      preservedDataAttributes: elements.reduce(
        (count, element) => count + [...element.attributes].filter(attr => attr.name.startsWith("data-")).length,
        0
      )
    };
  };
})();