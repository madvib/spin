## Open Studio in your project

With Node.js and npm installed, run this from your app or workspace:

```bash
npx @spinjs/dev init
```

Keep the terminal open. If Studio doesn’t open in your browser, follow the local link in the terminal.

## Choose where the design system lives

**For one app**, choose the folder with the app’s `package.json`. Studio creates a `spin/` directory for your design system and a `spin.ts` file at the app root to select the brand.

**For several apps**, create a package in a separate folder, such as `packages/ui`. Studio creates the design system there without publishing it. [Connect one app to the package](/docs/getting-started/design-systems#share-the-system-across-apps) to try it out. The app is where you’ll put `spin.ts` and run the example below.

## Name it and pick a starting design

- **Design system name** is the name you’ll import in code.
- **Brand name** identifies the colors, type and other choices you’ll use in this app.

> **Example:** The Lantern imports `@lantern/ui` and stores its brand choices in `spin/lantern/tokens.json`. Its festival site can use another brand without changing those imports.

Choose a starting design and note its primary color. Keep `label` and `checkbox` selected in the list of primitives. You can skip the agent integrations for now.

Review the proposed files and install command, then apply the changes.

Finish any steps under **Action required**. The app needs the [Spin plugin in its build](/docs/getting-started/install) and one stylesheet import where it loads global styles. If the import is already there, keep it. Otherwise, add this line, replacing `@<your-design-system>` with the full import name you chose:

```ts title="Browser entry"
import "@<your-design-system>/styles.css";
```

## Add a setting to your app

Use the same import name below. The `label` and `checkbox` [primitives](/docs/primitives/using) supply the styles. The browser handles the click and the keyboard.

In React, render `<ReceiptOption />` on an existing screen:

```tsx title="React"
import { checkbox, label } from "@<your-design-system>/primitives";

export function ReceiptOption() {
  return (
    <label className={label()}>
      <input type="checkbox" name="receipt" className={checkbox()} />
      Email me a receipt
    </label>
  );
}
```

In plain JavaScript, call `document.body.append(receiptOption())` after the page loads:

```js title="JavaScript"
import { checkbox, label } from "@<your-design-system>/primitives";

export function receiptOption() {
  const option = document.createElement("label");
  option.className = label();
  const input = document.createElement("input");
  input.type = "checkbox";
  input.name = "receipt";
  input.className = checkbox();
  option.append(input, "Email me a receipt");
  return option;
}
```

Run your usual production build and open the result. Click the words **Email me a receipt**. The box should fill with your brand’s primary color. With the box focused, press Space to clear it.

If clicking works but you see the browser’s default checkbox, check that the page [loads the generated CSS](/docs/getting-started/install#verify). If only the box responds, check that the text and input are inside the same label.

## Give your agent a first task

Once you’ve [connected your agent](/docs/tooling/mcp), ask it to try a change that you can judge on screen:

> Make the receipt option easier to use on a touchscreen. Look up the sizes our checkbox supports and try the next size up here only. Keep the whole label tappable. Show me what changed and check that Space still toggles it.
