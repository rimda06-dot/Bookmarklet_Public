(() => {
  "use strict";

  window.ExternalXhtmlProcessor = function(sourceBody, viewerCssText, originalCssText) {
    if (!(sourceBody instanceof Element)) {
      throw new TypeError("Invalid element input.");
    }
    if (typeof viewerCssText !== "string" || typeof originalCssText !== "string") {
      throw new TypeError("Invalid style input.");
    }

    const clone = sourceBody.cloneNode(true);
    const elements = [clone, ...clone.querySelectorAll("*")];
    const removeAttributes = [
      "data-p-id",
      "data-original-font-size",
      "data-original-line-height"
    ];
    const removeImageAttributes = [
      "data-width",
      "data-height",
      "data-ratio",
      "data-name",
      "data-is-cover",
      "data-dummy-src",
      "data-src",
      "data-fixed-width",
      "data-fixed-height",
      "draggable",
      "class",
      "style"
    ];

    elements.forEach(element => {
      removeAttributes.forEach(attribute => element.removeAttribute(attribute));

      if (element.tagName === "IMG") {
        removeImageAttributes.forEach(attribute => element.removeAttribute(attribute));
      }

      if (element.hasAttribute("style")) {
        element.style.removeProperty("font-size");
        element.style.removeProperty("line-height");

        if (!element.getAttribute("style").trim()) {
          element.removeAttribute("style");
        }
      }
    });

    const title = String(window.__externalXhtmlTitle || document.title || "Document").trim();
    const escapeXml = value => String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&apos;");

    const serializer = new XMLSerializer();
    const bodyContent = [...clone.childNodes]
      .map(node => serializer.serializeToString(node))
      .join("\r\n");

    const xhtml =
      '<?xml version="1.0" encoding="utf-8"?>\r\n' +
      '<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.1//EN"\r\n' +
      ' "http://www.w3.org/TR/xhtml11/DTD/xhtml11.dtd">\r\n' +
      '<html xmlns="http://www.w3.org/1999/xhtml">\r\n' +
      '<head><title>' + escapeXml(title) + '</title></head>\r\n' +
      '<body>\r\n' + bodyContent + '\r\n</body>\r\n' +
      '</html>';

    return {
      success: true,
      title,
      xhtml,
      paragraphCount: clone.querySelectorAll("p").length,
      imageCount: clone.querySelectorAll("img").length,
      elementCount: elements.length
    };
  };
})();