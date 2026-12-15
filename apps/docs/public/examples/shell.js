/**
 * The prebuilt preview surface.
 *
 * One persistent iframe owns the framework module and the theme stylesheet.
 * The docs posts a selection; this shell unmounts the previous subject,
 * mounts the new one, and never reloads the document.
 *
 * Selection is a generation: a framework module arrives asynchronously, and a
 * later selection that lands first must not be overwritten by an earlier
 * import resolving late.
 */
const root = document.getElementById("root");
const theme = document.getElementById("spin-theme");
let reportQueued = false;
let lastReported = 0;
const reportHeight = () => {
  if (reportQueued || root === null) return;
  reportQueued = true;
  requestAnimationFrame(() => {
    reportQueued = false;
    const padding = getComputedStyle(document.body);
    // Measure content by its rects, not root.scrollHeight: scrollHeight
    // follows the (resized) root height once content fits, which would
    // ratchet the reported height upward on every resize cycle.
    const rootTop = root.getBoundingClientRect().top;
    let contentBottom = rootTop;
    for (const child of root.children) {
      contentBottom = Math.max(contentBottom, child.getBoundingClientRect().bottom);
    }
    const height = Math.ceil(
      contentBottom -
        rootTop +
        parseFloat(padding.paddingTop) +
        parseFloat(padding.paddingBottom),
    );
    // Body padding is viewport-relative, so resizing the iframe changes the
    // padding itself; re-reporting until stable converges in a step or two.
    if (height === lastReported) return;
    lastReported = height;
    parent.postMessage({ type: "spin-preview-height", height }, location.origin);
  });
};
if (root !== null) {
  new MutationObserver(reportHeight).observe(root, {
    childList: true,
    subtree: true,
    characterData: true,
  });
  new ResizeObserver(reportHeight).observe(root);
}
const resetView = () => {
  if (root !== null) root.scrollTo({ left: 0, top: 0 });
};
let unmount = null;
let generation = 0;

window.addEventListener("message", (event) => {
  if (event.origin !== location.origin) return;
  const data = event.data;
  if (typeof data !== "object" || data === null || data.type !== "spin-preview") {
    return;
  }
  const mine = ++generation;
  if (theme !== null && typeof data.themeCss === "string") {
    theme.textContent = data.themeCss;
  }
  if (typeof data.mode === "string") {
    document.documentElement.dataset.mode = data.mode;
  }
  if (typeof unmount === "function") {
    unmount();
    unmount = null;
  }
  if (root === null) return;
  root.replaceChildren();
  if (data.kind === "markup") {
    root.innerHTML = typeof data.html === "string" ? data.html : "";
    resetView();
    reportHeight();
    return;
  }
  if (data.kind !== "module" || typeof data.url !== "string") return;
  void import(data.url)
    .then((module) => {
      if (mine !== generation) return;
      if (typeof module.mount !== "function") {
        throw new Error("prebuilt example has no mount export");
      }
      unmount = module.mount(root, data.subject);
      resetView();
      reportHeight();
    })
    .catch((error) => {
      if (mine !== generation) return;
      root.textContent = error instanceof Error ? error.message : String(error);
    });
});

parent.postMessage({ type: "spin-shell-ready" }, location.origin);
