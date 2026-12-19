(() => {
  "use strict";

  window.ExternalXhtmlProcessor = function (sourceBody) {
    if (!(sourceBody instanceof Element)) {
      throw new TypeError("전달받은 본문 DOM이 올바르지 않아.");
    }

    const text = sourceBody.innerText.trim();
    if (!text) {
      throw new Error("본문 내용이 비어 있어.");
    }
    if (/ISBN|발행인/i.test(text)) {
      throw new Error("ISBN 또는 발행인 정보가 포함된 페이지는 제외했어.");
    }

    const clone = sourceBody.cloneNode(true);
    const removeAttrs = [
      "data-p-id",
      "data-original-font-size",
      "data-original-line-height"
    ];
    const removeImageAttrs = [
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

    [clone, ...clone.querySelectorAll("*")].forEach(element => {
      removeAttrs.forEach(name => element.removeAttribute(name));

      if (element.tagName === "IMG") {
        removeImageAttrs.forEach(name => element.removeAttribute(name));
      }

      if (element.hasAttribute("style")) {
        element.style.removeProperty("font-size");
        element.style.removeProperty("line-height");

        if (!element.getAttribute("style").trim()) {
          element.removeAttribute("style");
        }
      }
    });

    const title = (document.title || "본문").trim() || "본문";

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
      '<head><title>' + escapeXml(title) + '</title></head>\r\n' +
      '<body>\r\n' + bodyHtml + '\r\n</body>\r\n' +
      '</html>';

    const filename = title.replace(/[\\/:*?"<>|]/g, "_") + ".xhtml";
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
      filename
    };
  };
})();