export function workbenchHost(script: string): string {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <link rel="icon" href="data:," />
  <title>Spin · Studio</title>
</head>
<body><main id="stage"></main><script type="module" src="${script
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")}"></script></body>
</html>`;
}
