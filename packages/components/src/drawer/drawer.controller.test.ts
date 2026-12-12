test("attach before the panel exists still opens it once appended", () => {
  const el = document.createElement("div");
  document.body.appendChild(el);
  const api = attachDrawer(el);
  const panel = document.createElement("dialog") as HTMLDialogElement;
  panel.showModal = (): void => {
    panel.open = true;
  };
  el.appendChild(panel);
  api.show();
  equal(panel.open, true);
  equal(api.open, true);
  el.remove();
});
