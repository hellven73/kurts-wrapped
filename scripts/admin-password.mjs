import { pbkdf2Sync, randomBytes } from "node:crypto";
if (!process.stdin.isTTY) {
  throw new Error(
    "Run this in an interactive terminal to keep the password off command lines.",
  );
}
process.stdout.write("New admin password: ");
process.stdin.setRawMode(true);
process.stdin.resume();
const password = await new Promise((resolve) => {
  let value = "";
  process.stdin.on("data", (chunk) => {
    for (const ch of chunk.toString()) {
      if (ch === "\u0003") {
        process.stdin.setRawMode(false);
        process.exit(1);
      }
      if (ch === "\r" || ch === "\n") {
        process.stdin.setRawMode(false);
        process.stdin.pause();
        resolve(value);
        return;
      }
      if (ch === "\u007f" || ch === "\b") value = value.slice(0, -1);
      else value += ch;
    }
  });
});
process.stdout.write("\n");
if (password.length < 9) throw new Error("Use at least nine characters.");
const salt = randomBytes(24),
  hash = pbkdf2Sync(password, salt, 210000, 32, "sha256").toString("hex");
const encoded = `pbkdf2$210000$${salt.toString("hex")}$${hash}`;
console.log(
  `Run this privately in the project SQL Editor. Do not commit it.\nbegin;\ninsert into public.wrapped_admin_credentials(id,password_hash) values(true,'${encoded}') on conflict(id) do update set password_hash=excluded.password_hash;\ndelete from public.wrapped_admin_sessions;\ncommit;`,
);
