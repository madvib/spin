Spin checks what the theme can prove, not subjective taste.

A useful finding names either a dead class or two decisions that disagree. If the theme cannot prove the problem, the rule stays quiet.

## The theme owns the decision

An element receives its visual defaults from the theme. A utility that repeats the same value is redundant; a utility that fights the element is a contradiction; a fill without its paired ink is unreadable. The rule's job is to point back to the contract, not to invent a second design system.

## Variants are closed; `bare` is explicit

An element supports the variants it declares. `ghost` releases some chrome while keeping the control's shape. `bare` releases the visual skin entirely, which makes the author responsible for naming the replacement—including the paired foreground ink.

## One engine, several surfaces

The production build owns release enforcement. Oxlint, ESLint, the LSP, Studio diagnostics, and MCP findings expose the same project facts at different moments. A project can tune advisory rules without changing what the build enforces.

## Checks must fail loudly

A check that passes while the product is broken is worse than no check. Every rule has a failing fixture and a working remedy, and every fix is validated through the real diagnostics engine.
