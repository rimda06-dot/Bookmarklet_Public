(() => {
  "use strict";

  window.ExternalXhtmlProcessor = function(sourceBody, viewerCssText, originalCssText) {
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
      paragraphCount: sourceBody.querySelectorAll("p").length,
      imageCount: sourceBody.querySelectorAll("img").length,
      dataAttributeCount: elements.reduce(
        (count, element) => count + [...element.attributes].filter(attr => attr.name.startsWith("data-")).length,
        0
      )
    };
  };
})();