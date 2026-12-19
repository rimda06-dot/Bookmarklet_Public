(() => {
  "use strict";

  const pages = [];

  window.ExternalXhtmlProcessor = function (sourceBody, viewerCssText, originalCssText) {
    if (!(sourceBody instanceof Element)) {
      throw new TypeError("전달받은 본문 요소가 올바르지 않아.");
    }
    if (typeof viewerCssText !== "string" || !viewerCssText.trim()) {
      throw new TypeError("표시 CSS 원문이 전달되지 않았어.");
    }
    if (typeof originalCssText !== "string" || !originalCssText.trim()) {
      throw new TypeError("기본 CSS 원문이 전달되지 않았어.");
    }

    const readCssRules = cssText => {
      const style = document.createElement("style");
      style.textContent = cssText;
      document.head.appendChild(style);

      try {
        return [...style.sheet.cssRules];
      } catch (error) {
        throw new Error("CSS 분석 실패: " + error.message);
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
      throw new Error("표시 CSS에서 선언 속성을 찾지 못했어.");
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

    const serializer = new XMLSerializer();
    const bodyHtml = [...clone.childNodes]
      .map(node => serializer.serializeToString(node))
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

    const page = {
      index: pages.length + 1,
      title,
      xhtml,
      originalCssText,
      viewerCssText,
      paragraphCount: clone.querySelectorAll("p").length,
      elementCount: clone.querySelectorAll("*").length,
      removedViewerPropertyCount,
      removedOriginalFontSizeCount,
      preservedDataAttributeCount: elements.reduce(
        (count, element) => count + [...element.attributes].filter(attr => attr.name.startsWith("data-")).length,
        0
      )
    };

    pages.push(page);

    return {
      success: true,
      pageIndex: page.index,
      title: page.title,
      paragraphCount: page.paragraphCount,
      elementCount: page.elementCount,
      removedViewerPropertyCount: page.removedViewerPropertyCount,
      removedOriginalFontSizeCount: page.removedOriginalFontSizeCount,
      preservedDataAttributeCount: page.preservedDataAttributeCount,
      collectedPageCount: pages.length
    };
  };

  window.ExternalXhtmlProcessor.check = function (sourceBody, viewerCssText, originalCssText) {
    if (!(sourceBody instanceof Element)) {
      throw new TypeError("Invalid element input.");
    }
    if (typeof viewerCssText !== "string" || !viewerCssText.trim()) {
      throw new TypeError("First style text is missing.");
    }
    if (typeof originalCssText !== "string" || !originalCssText.trim()) {
      throw new TypeError("Second style text is missing.");
    }

    const elements = [sourceBody, ...sourceBody.querySelectorAll("*")];
    return {
      success: true,
      elementReceived: true,
      viewerCssReceived: true,
      originalCssReceived: true,
      elementCount: elements.length,
      paragraphCount: sourceBody.querySelectorAll("p").length,
      imageCount: sourceBody.querySelectorAll("img").length,
      dataAttributeCount: elements.reduce(
        (count, element) => count + [...element.attributes].filter(attr => attr.name.startsWith("data-")).length,
        0
      ),
      viewerCssLength: viewerCssText.length,
      originalCssLength: originalCssText.length
    };
  };

  window.ExternalXhtmlProcessor.reset = function () {
    pages.length = 0;
    return true;
  };

  window.ExternalXhtmlProcessor.getPages = function () {
    return pages.slice();
  };
})();