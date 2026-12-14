// Use only machine-generated 256-bit secrets. Never accept human passwords here.
import { createHash, randomBytes } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
const [action, user] = process.argv.slice(2);
const file = new URL("../managers.json", import.meta.url);
const accounts = JSON.parse(readFileSync(file));
if (
  !/^[a-z][a-z0-9_-]{1,39}$/.test(user || "") ||
  !["issue", "revoke"].includes(action)
)
  throw Error("Usage: node tools/manager.mjs issue|revoke username");
if (action === "issue") {
  if (!Object.hasOwn(accounts, user)) throw Error("Create new administrators through /admin. This tool only rotates existing recovery credentials.");
  const secret = randomBytes(32).toString("base64url");
  accounts[user] = createHash("sha256").update(secret).digest("hex");
  console.log(
    "https://ufcsa.org/admin\nUsername: " + user + "\nPassword: " + secret,
  );
} else delete accounts[user];
writeFileSync(file, JSON.stringify(accounts, null, 2) + "\n");
