import { readFileSync } from "node:fs";

const source = readFileSync("src/lib/server-functions.ts", "utf8");
const declarations = [
  ...source.matchAll(/export const (\w+) = createServerFn\(\{ method: "POST" \}\)/g),
];

if (declarations.length === 0) {
  throw new Error("No POST server functions were found; security audit cannot pass.");
}

const failures = [];
for (let i = 0; i < declarations.length; i += 1) {
  const current = declarations[i];
  const next = declarations[i + 1];
  const chunk = source.slice(current.index, next?.index ?? source.length);
  const name = current[1];

  if (!chunk.includes(".middleware([requireSupabaseAuth])")) {
    failures.push(`${name}: missing requireSupabaseAuth middleware`);
  }
  if (!chunk.includes("enforceServerRateLimit(")) {
    failures.push(`${name}: missing database-backed rate limiting`);
  }
}


const mentorStart = source.indexOf("export const mentorChatFn");
const mentorEnd = source.indexOf("export const polishPortfolioFn", mentorStart);
const mentorChunk = mentorStart >= 0
  ? source.slice(mentorStart, mentorEnd >= 0 ? mentorEnd : source.length)
  : "";

if (!mentorChunk.includes('.from("my_path_actions")') || !mentorChunk.includes("nextAction: nextActionRes.data")) {
  failures.push("mentorChatFn: missing saved MyPath next-action context");
}

if (failures.length > 0) {
  console.error("Server function security contract failed:");
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
} else {
  console.log(
    `Server function security contract passed (${declarations.length} POST handlers: auth + rate limiting).`,
  );
}
