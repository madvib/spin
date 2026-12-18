export const PRIMITIVES_SNIPPETS = {
  form: `import { button, card, field } from "@<your-design-system>/primitives";

export function Showtime() {
  const frame = card({ padding: "compact" });

  return (
    <form class={frame.root}>
      <label>
        <span class={frame.title}>Showtime</span>
        <select name="showtime" class={field()}>
          <option>6:00 pm</option>
          <option>8:00 pm</option>
          <option>10:00 pm</option>
        </select>
      </label>
      <div class={frame.footer}>
        <button type="reset" class={button({ tone: "secondary" })}>
          Reset
        </button>
      </div>
    </form>
  );
}`,
} as const;
