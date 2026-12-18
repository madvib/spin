import { createResource, createSignal, For, Show } from "solid-js";
import { designLanguages } from "@spinjs/theme";
import { cx, ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "studio-ui/tokens";
import { icon } from "studio-ui/icons";
import { badge, button, field } from "studio-ui/primitives";
import { caption, mono, quiet, row, smallPanel, spread, stack, surface } from "./chrome.ts";
import { spinRpc } from "./rpc.ts";

interface ProjectTheme {
  readonly name: string;
  readonly text: string;
  readonly file: string | null;
  readonly origin: "local" | "brand" | "verbatim";
}

interface ProjectReport {
  readonly root: string;
}

interface WriteResult {
  readonly error: string | null;
}

/** The editor's seat, kept under the same key the full Studio reads. */
const SEAT_KEY = "spin-studio-theme";

const heading = ui({ textStyle: "heading", overflowWrap: "anywhere" });
const accent = ui({ color: tokens.color.primary, flexShrink: 0 });
const warning = ui({ color: tokens.color.semantic.error });
const form = cx(
  surface,
  ui({ gap: tokens.spacing[2], backgroundColor: tokens.color.neutral[50] }),
);
const entry = cx(
  surface,
  ui({ gap: tokens.spacing[2], padding: tokens.spacing[3] }),
);
const actions = cx(row, ui({ flexWrap: "wrap", gap: tokens.spacing[2] }));

export function BrandsPanel(props: { readonly close: () => void }) {
  const [themes, { refetch }] = createResource(() =>
    spinRpc<ProjectTheme[]>("project/themes/list", {}),
  );
  const [project] = createResource(() => spinRpc<ProjectReport>("project/current", {}));

  let initialSeat = "";
  try {
    initialSeat = localStorage.getItem(SEAT_KEY) ?? "";
  } catch {
    // Private mode: no seat is remembered.
  }
  const [seat, setSeat] = createSignal(initialSeat);
  const seatBrand = (name: string) => {
    setSeat(name);
    try {
      localStorage.setItem(SEAT_KEY, name);
    } catch {
      // Private mode: the seat lasts for this panel.
    }
  };

  const [name, setName] = createSignal("");
  const [language, setLanguage] = createSignal(Object.keys(designLanguages)[0] ?? "minimal");
  const [primary, setPrimary] = createSignal("");
  const [busy, setBusy] = createSignal(false);
  const [failure, setFailure] = createSignal<string>();
  const [notice, setNotice] = createSignal<string>();

  const [drafts, setDrafts] = createSignal<Readonly<Record<string, string>>>({});
  const [rowFailure, setRowFailure] = createSignal<Readonly<Record<string, string>>>({});
  const [renaming, setRenaming] = createSignal<string>();

  const languages = Object.keys(designLanguages);

  async function create(): Promise<void> {
    const brand = name().trim();
    const root = project()?.root;
    if (brand === "" || root === undefined) return;
    setBusy(true);
    setFailure(undefined);
    setNotice(undefined);
    try {
      const made = await spinRpc<WriteResult>("project/brand/create", { root, name: brand });
      if (made.error !== null) {
        setFailure(made.error);
        return;
      }
      await refetch();
      const chosen = language();
      if (chosen !== "") {
        const languaged = await spinRpc<WriteResult>("project/brand/setDesignLanguage", {
          root,
          brand,
          language: chosen,
        });
        if (languaged.error !== null) {
          setFailure(languaged.error);
          return;
        }
        await refetch();
      }
      const color = primary().trim();
      if (color !== "") {
        const seeded = await spinRpc<WriteResult>("project/brand/setPalette", {
          root,
          brand,
          primary: color,
        });
        if (seeded.error !== null) {
          setFailure(seeded.error);
          return;
        }
        await refetch();
      }
      setName("");
      setPrimary("");
      setNotice(`Created ${brand}.`);
    } catch (error) {
      setFailure(error instanceof Error ? error.message : String(error));
    } finally {
      setBusy(false);
    }
  }

  async function rename(brand: string): Promise<void> {
    const root = project()?.root;
    const to = (drafts()[brand] ?? "").trim();
    if (root === undefined || to === "" || to === brand) return;
    setRenaming(brand);
    setRowFailure((prev) => {
      const next = { ...prev };
      delete next[brand];
      return next;
    });
    try {
      const renamed = await spinRpc<WriteResult>("project/brand/rename", { root, brand, to });
      if (renamed.error !== null) {
        setRowFailure((prev) => ({ ...prev, [brand]: renamed.error! }));
        return;
      }
      if (seat() === brand) seatBrand(to);
      setDrafts((prev) => {
        const next = { ...prev };
        delete next[brand];
        return next;
      });
      await refetch();
      setNotice(`Renamed ${brand} to ${to}.`);
    } catch (error) {
      setRowFailure((prev) => ({
        ...prev,
        [brand]: error instanceof Error ? error.message : String(error),
      }));
    } finally {
      setRenaming(undefined);
    }
  }

  return (
    <section
      aria-label="Brands"
      class={ui({
        position: "fixed",
        inset: 0,
        overflow: "auto",
        backgroundColor: tokens.color.neutral[50],
        padding: tokens.spacing[6],
        pointerEvents: "auto",
        color: tokens.color.text,
      })}
    >
      <div class={stack}>
        <div class={spread}>
          <div class={row}>
            <span class={cx(icon("layers", { size: "md" }), accent)} />
            <h2 class={heading}>Brands</h2>
          </div>
          <button
            type="button"
            class={quiet}
            aria-label="Close brands"
            on:click={() => props.close()}
          >
            <span class={icon("close", { size: "sm" })} />
          </button>
        </div>

        <Show when={failure()}>
          {(message) => (
            <p role="alert" class={cx(caption, warning, ui({ margin: 0 }))}>
              {message()}
            </p>
          )}
        </Show>
        <Show when={notice()}>
          {(message) => (
            <p role="status" class={cx(caption, ui({ margin: 0 }))}>
              {message()}
            </p>
          )}
        </Show>

        <form
          class={form}
          onSubmit={(event) => {
            event.preventDefault();
            void create();
          }}
        >
          <span class={ui({ textStyle: "body-emphasized" })}>Create a brand</span>
          <label class={stack}>
            <span class={caption}>Brand name</span>
            <input
              type="text"
              class={field()}
              aria-label="Brand name"
              placeholder="amber"
              value={name()}
              onInput={(event) => setName(event.currentTarget.value)}
            />
          </label>
          <label class={stack}>
            <span class={caption}>Design language</span>
            <select
              class={field()}
              aria-label="Design language"
              value={language()}
              onChange={(event) => setLanguage(event.currentTarget.value)}
            >
              <For each={languages}>
                {(lang) => <option value={lang}>{lang}</option>}
              </For>
            </select>
          </label>
          <label class={stack}>
            <span class={caption}>Primary color (optional)</span>
            <input
              type="text"
              class={field()}
              aria-label="Primary color"
              placeholder="#1d4ed8"
              value={primary()}
              onInput={(event) => setPrimary(event.currentTarget.value)}
            />
          </label>
          <button
            type="submit"
            class={button({ tone: "primary", size: "sm" })}
            disabled={busy() || name().trim() === "" || project() === undefined}
          >
            {busy() ? "Creating…" : "Create brand"}
          </button>
        </form>

        <Show when={themes.error}>
          <div class={stack} role="alert">
            <span class={caption}>The brands could not be read.</span>
            <button
              type="button"
              class={cx(button({ tone: "secondary", size: "sm" }), row)}
              on:click={() => void refetch()}
            >
              <span class={icon("refresh-cw", { size: "sm" })} />
              Retry
            </button>
          </div>
        </Show>

        <Show when={!themes.error && themes.loading && themes() === undefined}>
          <span class={caption}>Loading brands…</span>
        </Show>

        <Show when={!themes.error && themes()}>
          {(list) => (
            <Show
              when={list().length > 0}
              fallback={
                <div class={cx(stack, smallPanel)}>
                  <span class={ui({ textStyle: "body-emphasized" })}>No brands yet</span>
                  <span class={caption}>Create one above to write spin/&lt;brand&gt;/.</span>
                </div>
              }
            >
              <div
                role="list"
                aria-label="Brands and themes"
                class={ui({
                  display: "flex",
                  flexDirection: "column",
                  gap: tokens.spacing[2],
                })}
              >
                <For each={list()}>
                  {(theme) => {
                    const seated = () => seat() === theme.name;
                    return (
                      <div role="listitem" class={entry}>
                        <div class={spread}>
                          <div class={stack}>
                            <span class={row}>
                              <span class={ui({ textStyle: "label", overflowWrap: "anywhere" })}>
                                {theme.name}
                              </span>
                              <Show when={seated()}>
                                <span
                                  data-testid="active-brand"
                                  data-brand={theme.name}
                                  aria-label={`Active brand: ${theme.name}`}
                                  class={badge({ tone: "primary", size: "sm" })}
                                >
                                  Active
                                </span>
                              </Show>
                            </span>
                            <span class={mono}>
                              {theme.file ?? `served from the ${theme.origin} layer`}
                            </span>
                          </div>
                          <div class={actions}>
                            <button
                              type="button"
                              class={button({
                                tone: seated() ? "primary" : "secondary",
                                size: "sm",
                              })}
                              aria-pressed={seated()}
                              disabled={seated()}
                              on:click={() => seatBrand(theme.name)}
                            >
                              {seated() ? "Seated" : "Seat"}
                            </button>
                          </div>
                        </div>
                        <Show when={theme.origin === "local"}>
                          <div class={row}>
                            <input
                              type="text"
                              class={cx(field({ size: "sm" }), ui({ minWidth: 0, flex: 1 }))}
                              aria-label={`Rename ${theme.name}`}
                              placeholder="new-name"
                              value={drafts()[theme.name] ?? ""}
                              onInput={(event) => {
                                const value = event.currentTarget.value;
                                setDrafts((prev) => ({ ...prev, [theme.name]: value }));
                                setRowFailure((prev) => {
                                  const next = { ...prev };
                                  delete next[theme.name];
                                  return next;
                                });
                              }}
                              onKeyDown={(event) => {
                                if (event.key === "Enter") {
                                  event.preventDefault();
                                  void rename(theme.name);
                                }
                              }}
                            />
                            <button
                              type="button"
                              class={button({ tone: "secondary", size: "sm" })}
                              disabled={
                                renaming() === theme.name ||
                                (drafts()[theme.name] ?? "").trim() === ""
                              }
                              on:click={() => void rename(theme.name)}
                            >
                              Rename
                            </button>
                          </div>
                        </Show>
                        <Show when={rowFailure()[theme.name]}>
                          {(message) => (
                            <p role="alert" class={cx(caption, warning, ui({ margin: 0 }))}>
                              {message()}
                            </p>
                          )}
                        </Show>
                      </div>
                    );
                  }}
                </For>
              </div>
            </Show>
          )}
        </Show>
      </div>
    </section>
  );
}
