import "../styles/codeblock.css";

declare global {
  interface Window {
    CODE_CONFIG?: {
      beautify?: boolean;
      highlightCopy?: boolean;
      highlightLang?: boolean;
      highlightHeightLimit?: number;
      isHighlightShrink?: boolean;
      copy: {
        success: string;
        error: string;
        noSupport: string;
      };
    };
  }
}

function addHighlightTool(): void {
  const runtimeConfig = window.CODE_CONFIG;

  if (!runtimeConfig?.beautify) {
    return;
  }

  const isHidden = (element: HTMLElement): boolean =>
    element.offsetHeight === 0 && element.offsetWidth === 0;
  const { highlightCopy, highlightLang, highlightHeightLimit } = runtimeConfig;
  const isHighlightShrink = runtimeConfig.isHighlightShrink;
  const isShowTool =
    highlightCopy || highlightLang || isHighlightShrink !== undefined;
  const highlightedFigures =
    document.querySelectorAll<HTMLElement>("figure.shiki");
  const hasMeta = Array.from(highlightedFigures).some(
    (item) => item.dataset.meta,
  );

  if (
    !(
      (isShowTool || hasMeta || highlightHeightLimit) &&
      highlightedFigures.length
    )
  ) {
    return;
  }

  const highlightShrinkClass = isHighlightShrink === true ? "closed" : "";
  const highlightShrinkElement =
    isHighlightShrink !== undefined
      ? `<span class="expand ${highlightShrinkClass}"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" aria-hidden="true" focusable="false"><path fill="currentColor" d="M233.4 406.6c12.5 12.5 32.8 12.5 45.3 0l192-192c12.5-12.5 12.5-32.8 0-45.3s-32.8-12.5-45.3 0L256 338.7 86.6 169.4c-12.5-12.5-32.8-12.5-45.3 0s-12.5 32.8 0 45.3l192 192z"/></svg></span>`
      : "";
  const highlightCopyElement = highlightCopy
    ? '<div class="copy-notice"></div><span class="copy-button" title="Copy Code"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 448 512" aria-hidden="true" focusable="false"><path fill="currentColor" d="M208 0H332.1c12.7 0 24.9 5.1 33.9 14.1l67.9 67.9c9 9 14.1 21.2 14.1 33.9V336c0 26.5-21.5 48-48 48H208c-26.5 0-48-21.5-48-48V48c0-26.5 21.5-48 48-48zM48 128h80v64H64V448H256V416h64v48c0 26.5-21.5 48-48 48H48c-26.5 0-48-21.5-48-48V176c0-26.5 21.5-48 48-48z"/></svg></span>'
    : "";

  const copy = async (text: string, context: HTMLElement): Promise<void> => {
    const showMessage = (message: string): void => {
      const previousElement =
        context.previousElementSibling as HTMLElement | null;

      if (!previousElement) {
        return;
      }

      previousElement.textContent = message;
      previousElement.style.opacity = "1";
      window.setTimeout(() => {
        previousElement.style.opacity = "0";
      }, 700);
    };

    if (
      document.queryCommandSupported &&
      document.queryCommandSupported("copy")
    ) {
      document.execCommand("copy");
      showMessage(runtimeConfig.copy.success);
      return;
    }

    if (navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(text);
        showMessage(runtimeConfig.copy.success);
      } catch {
        showMessage(runtimeConfig.copy.error);
      }
      return;
    }

    showMessage(runtimeConfig.copy.noSupport);
  };

  const highlightCopyHandler = (element: HTMLElement): void => {
    const buttonParent = element.parentNode as HTMLElement | null;

    if (!buttonParent) {
      return;
    }

    buttonParent.classList.add("copy-true");
    const selection = window.getSelection();
    const range = document.createRange();
    const codeElement = buttonParent.querySelector("div.codeblock .code pre");

    if (!selection || !codeElement) {
      buttonParent.classList.remove("copy-true");
      return;
    }

    range.selectNodeContents(codeElement);
    selection.removeAllRanges();
    selection.addRange(range);
    const text = selection.toString();
    const lastChild = element.lastElementChild as HTMLElement | null;

    if (lastChild) {
      void copy(text, lastChild);
    }

    selection.removeAllRanges();
    buttonParent.classList.remove("copy-true");
  };

  const highlightShrinkHandler = (element: HTMLElement): void => {
    const parent = element.parentNode as HTMLElement | null;

    if (!parent) {
      return;
    }

    const nextElements = Array.from(parent.children).slice(1) as HTMLElement[];
    element.firstElementChild?.classList.toggle("closed");

    if (nextElements.length === 0) {
      return;
    }

    const shouldExpand = isHidden(nextElements[nextElements.length - 1]);

    nextElements.forEach((nextElement) => {
      nextElement.style.display = shouldExpand ? "flex" : "none";
    });
  };

  const highlightToolsHandler = function (
    this: HTMLElement,
    event: Event,
  ): void {
    const target = event.target as HTMLElement | null;

    if (!target) {
      return;
    }

    if (target.closest(".expand")) {
      highlightShrinkHandler(this);
      return;
    }

    if (target.closest(".copy-button")) {
      highlightCopyHandler(this);
    }
  };

  const expandCode = function (this: HTMLElement): void {
    this.classList.toggle("expand-done");
  };

  function createElements(languageMarkup: string, item: HTMLElement): void {
    const fragment = document.createDocumentFragment();
    const meta = item.dataset.meta;

    if (isShowTool || meta) {
      const highlightTools = document.createElement("div");
      highlightTools.className = `shiki-tools ${highlightShrinkClass}`;
      highlightTools.innerHTML =
        highlightShrinkElement + languageMarkup + highlightCopyElement;

      if (meta) {
        const metaElement = document.createElement("div");
        metaElement.className = "code-meta";
        metaElement.textContent = meta;
        const languageElement = highlightTools.querySelector(".code-lang");
        const copyNotice = highlightTools.querySelector(".copy-notice");

        if (languageElement) {
          languageElement.insertAdjacentElement("afterend", metaElement);
        } else if (copyNotice) {
          highlightTools.insertBefore(metaElement, copyNotice);
        } else {
          highlightTools.appendChild(metaElement);
        }
      }

      highlightTools.addEventListener("click", highlightToolsHandler);
      fragment.appendChild(highlightTools);
    }

    if (highlightHeightLimit && item.offsetHeight > highlightHeightLimit + 30) {
      const expandButton = document.createElement("div");
      expandButton.className = "code-expand-btn";
      expandButton.innerHTML =
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 448 512" aria-hidden="true" focusable="false"><path fill="currentColor" d="M246.6 470.6c-12.5 12.5-32.8 12.5-45.3 0l-160-160c-12.5-12.5-12.5-32.8 0-45.3s32.8-12.5 45.3 0L224 402.7 361.4 265.4c12.5-12.5 32.8-12.5 45.3 0s12.5 32.8 0 45.3l-160 160zm160-352l-160 160c-12.5 12.5-32.8 12.5-45.3 0l-160-160c-12.5-12.5-32.8-12.5-45.3 0s-12.5 32.8 0 45.3l160 160c12.5 12.5 32.8 12.5 45.3 0l160-160c12.5-12.5 12.5-32.8 0-45.3s-32.8-12.5-45.3 0z"/></svg>';
      expandButton.addEventListener("click", expandCode);
      fragment.appendChild(expandButton);
    }

    item.insertBefore(fragment, item.firstChild);
  }

  highlightedFigures.forEach((item) => {
    if (highlightLang) {
      let languageName = item.className.split(" ")[1];

      if (languageName === "plain" || languageName === undefined) {
        languageName = "PlainText";
      }

      createElements(`<div class="code-lang">${languageName}</div>`, item);
      return;
    }

    createElements("", item);
  });
}

document.addEventListener("pjax:success", addHighlightTool);
document.addEventListener("DOMContentLoaded", addHighlightTool);
