import { readFile, writeFile, mkdir } from "node:fs/promises";
const edition = JSON.parse(
  await readFile(new URL("../wrapped.config.json", import.meta.url), "utf8"),
);
const apiOrigin = new URL(process.env.VITE_WRAPPED_API_URL || edition.apiUrl)
  .origin;
const dir = new URL("../dist/administration/", import.meta.url);
await mkdir(dir, { recursive: true });
const html = await readFile(
  new URL("../dist/index.html", import.meta.url),
  "utf8",
);
await writeFile(
  new URL("index.html", dir),
  html
    .replace(/<meta (?:property="og:[^"]+"|name="twitter:[^"]+")[^>]*>/g, "")
    .replace(
      "<head>",
      `<head><meta name="robots" content="noindex,nofollow"><meta name="referrer" content="no-referrer"><meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self' ${apiOrigin}; object-src 'none'; base-uri 'self'; form-action 'self'">`,
    )
    .replace(
      /<title>.*?<\/title>/,
      "<title>Administration · Kurt’s Wrapped</title>",
    ),
);
