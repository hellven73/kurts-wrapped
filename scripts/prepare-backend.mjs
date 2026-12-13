import { readFile, writeFile, mkdir } from "node:fs/promises";
const edition = JSON.parse(
  await readFile(new URL("../wrapped.config.json", import.meta.url), "utf8"),
);
const root = new URL(
  "../supabase/functions/kurts-wrapped/shared/",
  import.meta.url,
);
await mkdir(root, { recursive: true });
for (const name of ["data", "music", "config"]) {
  let source = await readFile(
    new URL(`../src/${name}.ts`, import.meta.url),
    "utf8",
  );
  source = source
    .replaceAll('"./music"', '"./music.ts"')
    .replaceAll('"./config"', '"./config.ts"')
    .replaceAll(
      '"../wrapped.config.json"',
      '"./edition.json" with {type:"json"}',
    );
  await writeFile(new URL(`${name}.ts`, root), source);
}
await writeFile(new URL("edition.json", root), JSON.stringify(edition));
const sql = await readFile(
  new URL("../supabase/schema.template.sql", import.meta.url),
  "utf8",
);
await writeFile(
  new URL("../supabase/schema.sql", import.meta.url),
  sql
    .replaceAll("__YEAR__", String(edition.year))
    .replaceAll("__TOTAL__", String(edition.totalTests)),
);
