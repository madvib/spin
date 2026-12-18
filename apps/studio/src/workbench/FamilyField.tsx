import { createEffect, createSignal, onCleanup, Show } from "solid-js";
import { ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "studio-ui/tokens";
import {
  catalogQueryForFamily,
  firstFamily,
  type CatalogFont,
  type SpinFontDeclaration,
} from "./fonts.ts";
import { spinRpc } from "./rpc.ts";

export { firstFamily };

const SANS_FALLBACK = "ui-sans-serif, system-ui, sans-serif";

/** Remove surrounding quotes from a family name. */
function unquote(name: string): string {
  return name.replace(/^["']|["']$/g, "");
}

/** The stack a catalogue family resolves to. */
function stackFor(font: CatalogFont): string {
  const category = font.category.toLowerCase();
  const fallback = category.includes("mono")
    ? "ui-monospace, monospace"
    : category === "serif" || category === "slab-serif"
      ? "Georgia, serif"
      : SANS_FALLBACK;
  return `"${font.family}", ${fallback}`;
}

async function searchFonts(
  query: string,
): Promise<{ fonts: readonly CatalogFont[]; error: string | null }> {
  try {
    const out = await spinRpc<{ fonts: readonly CatalogFont[]; error: string | null }>(
      "fonts/catalog",
      { query },
    );
    return { fonts: out.fonts, error: out.error };
  } catch (err) {
    return {
      fonts: [],
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

async function resolveFace(
  id: string,
): Promise<{ face?: SpinFontDeclaration; error?: string }> {
  try {
    const out = await spinRpc<{ face: unknown; error: string | null }>("fonts/face", { id });
    if (out.error !== null) return { error: out.error };
    if (out.face === null) return { error: "the provider returned no face" };
    return { face: out.face as SpinFontDeclaration };
  } catch (err) {
    return { error: err instanceof Error ? err.message : String(err) };
  }
}

export function FamilyField(props: {
  value: string;
  resolvedValue?: string;
  label: string;
  onCommit: (stack: string, font?: SpinFontDeclaration) => void;
}) {
  const [element, setElement] = createSignal<HTMLElementTagNameMap["studio-font-combobox"]>();
  const [catalogMatches, setCatalogMatches] = createSignal<readonly CatalogFont[]>([]);
  const [status, setStatus] = createSignal("");
  const items = () =>
    catalogMatches().map((font) => ({
      value: stackFor(font),
      label: font.family,
      group: font.category,
    }));
  const displayFamily = () => firstFamily(props.resolvedValue ?? props.value);
  let asked: string | undefined;
  let answered: string | undefined;
  const loadMatches = (raw: string) => {
    const query = catalogQueryForFamily(raw);
    if (query === null) {
      asked = undefined;
      answered = undefined;
      setCatalogMatches([]);
      setStatus("");
      return;
    }
    if (query === asked || query === answered) return;
    asked = query;
    void searchFonts(query).then(({ fonts, error }) => {
      if (asked !== query) return;
      answered = query;
      setCatalogMatches(error === null ? fonts : []);
      if (error !== null) {
        setStatus(`Font catalogue unavailable: ${error}`);
      } else if (fonts.length === 0) {
        setStatus(`No catalogue faces match "${query}".`);
      } else {
        setStatus("");
      }
    });
  };
  const selectMatch = (font: CatalogFont) => {
    setStatus(`Pinning ${font.family}…`);
    void resolveFace(font.id).then(({ face, error }) => {
      if (face === undefined) {
        setStatus(`Could not pin ${font.family}: ${error ?? "no face returned"}.`);
        return;
      }
      setStatus("");
      props.onCommit(stackFor(font), face);
    });
  };
  createEffect(() => {
    const host = element();
    // The element upgrades after first render; its inputValue prop still binds.
    if (typeof host?.setInputValue === "function") host.setInputValue(displayFamily());
  });
  createEffect(() => {
    const host = element() ?? null;
    if (host === null) return;
    const commit = (fromEnter: boolean) => {
      const input = host.querySelector("input");
      if (input === null) return;
      const typed = input.value.trim();
      if (typed === "") return;
      if (!fromEnter && (typed === displayFamily() || typed === props.value)) {
        return;
      }
      const matched = catalogMatches().find(
        (font) =>
          font.family.toLowerCase() === typed.toLowerCase() ||
          font.id.toLowerCase() === typed.toLowerCase(),
      );
      if (matched !== undefined) {
        selectMatch(matched);
        return;
      }
      if (typed.includes(",")) {
        props.onCommit(typed);
        return;
      }
      const clean = unquote(typed);
      props.onCommit(`"${clean}", ${SANS_FALLBACK}`);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Enter") commit(true);
    };
    const onFocusOut = () => commit(false);
    host.addEventListener("keydown", onKeyDown);
    host.addEventListener("focusout", onFocusOut);
    onCleanup(() => {
      host.removeEventListener("keydown", onKeyDown);
      host.removeEventListener("focusout", onFocusOut);
    });
  });
  return (
    <>
      <studio-font-combobox
        ref={(el) => {
          setElement(el);
        }}
        prop:items={items()}
        prop:allowCustomValue={true}
        prop:inputValue={displayFamily()}
        on:input-value-change={(event: CustomEvent<{ inputValue: string; reason?: string }>) => {
          if (event.detail.reason === "script") return;
          loadMatches(event.detail.inputValue);
        }}
        on:value-change={(event: CustomEvent<{ value: readonly string[] }>) => {
          const stack = event.detail.value[0];
          if (stack === undefined) return;
          const matched = catalogMatches().find(
            (font) => stackFor(font) === stack || font.family === stack,
          );
          if (matched !== undefined) {
            selectMatch(matched);
            return;
          }
          props.onCommit(stack);
        }}
      />
      <Show when={status().trim() !== ""}>
        <span
          role="status"
          class={ui({ textStyle: "caption", color: tokens.color.text_muted })}
        >
          {status()}
        </span>
      </Show>
    </>
  );
}

export default FamilyField;
