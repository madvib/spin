/** Type faces — the faces a theme loads, and the stack each family reads. */

import { createMemo, createResource, createSignal, For, Show } from "solid-js";
import { FamilyField, firstFamily } from "../../components/FamilyField.tsx";
import { tokenStatus } from "../../lib/live-edit.ts";
import { activeMode, activeName, noteRefusal, registry, themeText } from "../../lib/store.ts";
import { editFontFamily } from "../../lib/editing.ts";
import { fontDeclarationFor, injectFontFaces, type CatalogFont } from "../../lib/fonts.ts";
import { spinClient } from "../../lib/client.ts";
import StudioSelect from "../../components/StudioSelect.tsx";
import { Badge, ConcernPage, Frame, Section, TokenLine } from "../../components/Concern.tsx";
import { declaredFaces, familyRows, loadedFamilies, SYSTEM_STACKS } from "./type-shared.ts";
import { ui } from "@spinjs/spinnaret/runtime";
import { tokens } from "@spinjs/theme/tokens";
import { button } from "@spinjs/primitives";

export default function TypeFacesPage() {
  return (
    <ConcernPage title="Type">
      <Section
        title="Faces"
        fact={`${declaredFaces().length} faces`}
        info="The faces the theme loads, and the stack each family reads. Pick a webfont into the library or use system fonts."
      >
        <Show when={declaredFaces().length > 0} fallback={<p class={ui({ textStyle: "body" })}>This theme declares no faces yet.</p>}>
          <ul class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] })}>
            <For each={declaredFaces()}>{(slot) => <FacePickerRow slot={slot} />}</For>
          </ul>
        </Show>
        <FontDiscovery />
      </Section>
    </ConcernPage>
  );
}

/** One family as a picker row: the stack it reads, edited in place. */
function FacePickerRow(props: { slot: string }) {
  const rows = createMemo(familyRows);
  const row = () => rows().find((entry) => entry.path === `font.family.${props.slot}`);
  const family = () => firstFamily(row()?.value ?? "");
  const loaded = () => loadedFamilies();
  const status = createMemo(() =>
    tokenStatus(
      themeText(),
      registry()?.find((t) => t.name === activeName())?.text,
      `font.family.${props.slot}`,
      activeMode(),
    ),
  );
  return (
    <TokenLine
      path={`font.family.${props.slot}`}
      specimen={
        <span
          data-studio-specimen=""
          class={ui({
            minWidth: 0,
            flex: 1,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
            paddingInline: tokens.spacing[2],
            textStyle: "title",
          })}
          style={row() ? { "font-family": `var(${row()!.variable})` } : undefined}
        >
          AaBbCc 0123
        </span>
      }
      editor={
        <div
          class={ui({
            display: "flex",
            minWidth: 0,
            flexWrap: "wrap",
            alignItems: "center",
            gap: tokens.spacing[2],
          })}
        >
          <Show when={status().aliasOf}>
            {(target) => (
              <span
                class={ui({
                  borderRadius: tokens.radius.sm,
                  backgroundColor: tokens.color.surface_sunken,
                  paddingInline: tokens.spacing[1],
                  paddingBlock: tokens.spacing[1],
                  textStyle: "code",
                  color: tokens.color.text_muted,
                })}
                title={`Points at ${target()}`}
              >
                → {target().split(".").pop() ?? target()}
              </span>
            )}
          </Show>
          <Badge tone={loaded().includes(family()) ? "primary" : "info"}>
            {loaded().includes(family()) ? "webfont" : "system fonts"}
          </Badge>
          <div class={ui({ minWidth: 0, flex: 1 })}>
            <FamilyField
              value={row()?.value ?? ""}
              label={`font.family.${props.slot}`}
              onCommit={(stack, font) =>
                editFontFamily(["font", "family", props.slot], stack, font)
              }
            />
            <Show when={status().aliasOf}>
              <span
                class={ui({
                  display: "block",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                  textStyle: "caption",
                  color: tokens.color.text_muted,
                })}
                title={row()?.value ?? ""}
              >
                {row()?.value ?? ""}
              </span>
            </Show>
          </div>
        </div>
      }
    />
  );
}

/** Font discovery: webfonts from the catalogue plus system fonts, selected into the library. */
function FontDiscovery() {
  const [query, setQuery] = createSignal("");
  const [picked, setPicked] = createSignal<CatalogFont | undefined>(undefined);
  const [stack, setStack] = createSignal(SYSTEM_STACKS[0]!.stack);
  const [matches] = createResource(query, async (needle) => {
    if (needle.trim() === "") return [];
    const client = await spinClient();
    const listed = await client.fonts.catalog({ query: needle });
    const fonts = listed as readonly CatalogFont[];
    injectFontFaces(fonts.map((font) => fontDeclarationFor(font)));
    return fonts.slice(0, 8);
  });
  const selectIntoLibrary = (font: CatalogFont): void => {
    const declaration = fontDeclarationFor(font);
    injectFontFaces([declaration]);
    setPicked(font);
  };
  const commitLibraryPick = (): boolean => {
    const font = picked();
    if (font === undefined) {
      noteRefusal("Pick a webfont from the discovery list first.");
      return false;
    }
    return editFontFamily(
      ["font", "family", "sans"],
      `"${font.family}", ui-sans-serif, system-ui, sans-serif`,
      fontDeclarationFor(font),
    );
  };
  return (
    <Frame class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[2] })}>
      <div
        class={ui({
          display: "flex",
          flexWrap: "nowrap",
          alignItems: "center",
          gap: tokens.spacing[2],
        })}
      >
        <label
          class={ui({
            display: "flex",
            flexDirection: "row",
            flexWrap: "nowrap",
            alignItems: "center",
            gap: tokens.spacing[2],
          })}
        >
          Discover
          <input
            type="text"
            class={ui({ width: tokens.spacing[36] })}
            placeholder="Inter, Fraunces, JetBrains Mono"
            value={query()}
            onInput={(event) => setQuery(event.currentTarget.value)}
            aria-label="Discover webfonts by name"
          />
        </label>
        <Show when={matches.loading}>
          <span>Searching…</span>
        </Show>
      </div>
      <Show when={(matches() ?? []).length > 0}>
        <ul class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[1] })}>
          <For each={matches() ?? []}>
            {(font) => (
              <li
                class={ui({
                  display: "flex",
                  alignItems: "center",
                  gap: tokens.spacing[2],
                  flexWrap: "wrap",
                })}
              >
                <button
                  type="button"
                  class={button({ tone: "secondary", size: "sm" })}
                  aria-pressed={picked()?.id === font.id}
                  onClick={() => selectIntoLibrary(font)}
                >
                  {font.family}
                </button>
                <span>{font.category}</span>
              </li>
            )}
          </For>
        </ul>
      </Show>
      <div
        class={ui({
          display: "flex",
          flexDirection: "column",
          gap: tokens.spacing[2],
          borderTopWidth: tokens.border.width,
          borderStyle: "solid",
          borderColor: tokens.color.border,
          paddingTop: tokens.spacing[3],
        })}
      >
        <span
          class={ui({
            display: "flex",
            flexWrap: "nowrap",
            alignItems: "center",
            gap: tokens.spacing[2],
          })}
        >
          System fonts
          <StudioSelect
            label="System fonts for a family kept local"
            value={stack()}
            items={SYSTEM_STACKS.map((entry) => ({ value: entry.stack, label: entry.label }))}
            onPick={(value) => setStack(value)}
          />
        </span>
        <div
          class={ui({
            display: "flex",
            alignItems: "center",
            gap: tokens.spacing[2],
            flexWrap: "wrap",
          })}
        >
          <button
            type="button"
            class={button({ tone: "secondary", size: "sm" })}
            onClick={() => editFontFamily(["font", "family", "sans"], stack())}
          >
            Use system fonts
          </button>
          <Show when={picked()}>
            {(font) => (
              <button
                type="button"
                class={button({ tone: "secondary", size: "sm" })}
                onClick={commitLibraryPick}
              >
                Select {font().family} into the library
              </button>
            )}
          </Show>
        </div>
      </div>
    </Frame>
  );
}
