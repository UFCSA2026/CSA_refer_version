// Use only machine-generated 256-bit secrets. Never accept human passwords here.
import { createHash, randomBytes } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
const [action, user] = process.argv.slice(2);
const file = new URL("../managers.json", import.meta.url);
const accounts = JSON.parse(readFileSync(file));
if (action !== "issue" || user !== "president")
  throw Error("Usage: node tools/manager.mjs issue president");
const secret = randomBytes(32).toString("base64url");
accounts[user] = createHash("sha256").update(secret).digest("hex");
console.log(
  "https://ufcsa.org/admin\nUsername: " + user + "\nPassword: " + secret,
);

writeFileSync(file, JSON.stringify(accounts, null, 2) + "\n");
