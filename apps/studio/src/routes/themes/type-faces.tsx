/** Type faces — the faces a theme loads, and the stack each family reads. */

import { createMemo, createResource, createSignal, For, Show } from "solid-js";
import { FamilyField, firstFamily } from "../../components/FamilyField.tsx";
import { tokenStatus } from "../../lib/live-edit.ts";
import { activeMode, activeName, activeTree, noteRefusal, registry, themeText } from "../../lib/store.ts";
import { tokenValue } from "../../lib/overview.ts";
import { editFontFamily } from "../../lib/editing.ts";
import { type CatalogFont, type SpinFontDeclaration } from "../../lib/fonts.ts";
import { spinClient } from "../../lib/client.ts";
import StudioSelect from "../../components/StudioSelect.tsx";
import { Badge, ConcernPage, Frame, Section, TokenLine } from "../../components/Concern.tsx";
import {
  declaredFaces,
  FLEX_CENTER,
  FLEX_CENTER_WRAP,
  FLEX_COLUMN,
  familyRows,
  loadedFamilies,
  SYSTEM_STACKS,
} from "./type-shared.ts";
import { cx, ui, v } from "@spinjs/spinnaret/runtime";
import { tokens } from "studio-ui/tokens";
import { button } from "studio-ui/primitives";

const MAX_FONT_MATCHES = 8;
const FACE_SPECIMEN = ui({
  minWidth: 0,
  flex: 1,
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
  paddingInline: tokens.spacing[2],
  textStyle: "title",
  fontFamily: v("--face-font-family", tokens.font.family.sans),
});

export default function TypeFacesPage() {
  return (
    <ConcernPage title="Type">
      <Section
        title="Faces"
        fact={`${declaredFaces().length} faces`}
        info="The faces the theme loads, and the stack each family reads. Pick a webfont into the library or use system fonts."
      >
        <Show when={declaredFaces().length > 0} fallback={<p class={ui({ textStyle: "body" })}>This theme declares no faces yet.</p>}>
          <ul class={FLEX_COLUMN}>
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
  const resolvedValue = () => {
    const path = row()?.path;
    if (path === undefined) return "";
    return tokenValue(activeTree(), activeMode(), path) ?? row()?.value ?? "";
  };
  const family = () => firstFamily(resolvedValue());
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
          class={FACE_SPECIMEN}
          style={row() ? { "--face-font-family": `var(${row()!.variable})` } : undefined}
        >
          AaBbCc 0123
        </span>
      }
      editor={
        <div class={cx(FLEX_CENTER_WRAP, ui({ minWidth: 0 }))}>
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
          <Show when={!status().aliasOf}>
            <Badge tone={loaded().includes(family()) ? "primary" : "info"}>
              {loaded().includes(family()) ? "webfont" : "system fonts"}
            </Badge>
          </Show>
          <div class={ui({ minWidth: 0, flex: 1 })}>
            <FamilyField
              value={row()?.value ?? ""}
              resolvedValue={resolvedValue()}
              label={`font.family.${props.slot}`}
              onCommit={(stack, font) =>
                editFontFamily(["font", "family", props.slot], stack, font)
              }
            />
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
    if (needle.trim() === "") return { fonts: [] as readonly CatalogFont[], error: null as string | null };
    try {
      const client = await spinClient();
      const listed = await client.fonts.catalog({ query: needle });
      return {
        fonts: (listed.fonts as readonly CatalogFont[]).slice(0, MAX_FONT_MATCHES),
        error: listed.error,
      };
    } catch (err) {
      return { fonts: [] as readonly CatalogFont[], error: err instanceof Error ? err.message : String(err) };
    }
  });
  const selectIntoLibrary = (font: CatalogFont): void => {
    setPicked(font);
  };
  const commitLibraryPick = async (): Promise<boolean> => {
    const font = picked();
    if (font === undefined) {
      noteRefusal("Pick a webfont from the discovery list first.");
      return false;
    }
    try {
      const client = await spinClient();
      const result = await client.fonts.face({ id: font.id });
      if (result.error !== null || result.face === null) {
        noteRefusal(result.error ?? "the provider returned no face");
        return false;
      }
      return editFontFamily(
        ["font", "family", "sans"],
        `"${font.family}", ${SYSTEM_STACKS[0]!.stack}`,
        result.face as SpinFontDeclaration,
      );
    } catch (err) {
      noteRefusal(err instanceof Error ? err.message : String(err));
      return false;
    }
  };
  return (
    <Frame class={FLEX_COLUMN}>
      <div class={cx(FLEX_CENTER, ui({ flexWrap: "nowrap" }))}>
        <label class={cx(FLEX_CENTER, ui({ flexDirection: "row", flexWrap: "nowrap" }))}>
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
        <Show when={matches()?.error}>
          {(error) => (
            <p role="status" class={ui({ textStyle: "caption", color: tokens.color.text_muted })}>
              Font catalogue unavailable: {error()}
            </p>
          )}
        </Show>
        <Show
          when={
            !matches.loading &&
            query().trim() !== "" &&
            matches()?.error === null &&
            (matches()?.fonts.length ?? 0) === 0
          }
        >
          <p role="status" class={ui({ textStyle: "caption", color: tokens.color.text_muted })}>
            No catalogue faces match "{query()}".
          </p>
        </Show>
      </div>
      <Show when={(matches()?.fonts ?? []).length > 0}>
        <ul class={ui({ display: "flex", flexDirection: "column", gap: tokens.spacing[1] })}>
          <For each={matches()?.fonts ?? []}>
            {(font) => (
              <li class={FLEX_CENTER_WRAP}>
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
        class={cx(
          FLEX_COLUMN,
          ui({
            borderTopWidth: tokens.border.width,
            borderStyle: "solid",
            borderColor: tokens.color.border,
            paddingTop: tokens.spacing[3],
          }),
        )}
      >
        <span class={cx(FLEX_CENTER, ui({ flexWrap: "nowrap" }))}>
          System fonts
          <StudioSelect
            label="System fonts for a family kept local"
            value={stack()}
            items={SYSTEM_STACKS.map((entry) => ({ value: entry.stack, label: entry.label }))}
            onPick={(value) => setStack(value)}
          />
        </span>
        <div class={FLEX_CENTER_WRAP}>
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
                onClick={() => void commitLibraryPick()}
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
