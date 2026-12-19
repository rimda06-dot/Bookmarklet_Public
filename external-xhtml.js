(() => {
  "use strict";

  window.ExternalXhtmlProcessor = {
    check(sourceBody, viewerCssText, originalCssText) {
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
    }
  };
})();
