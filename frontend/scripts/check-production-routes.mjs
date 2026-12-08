import { readdir, readFile } from "node:fs/promises";
import { resolve } from "node:path";

const outputDirectory = resolve(".output");
const generatedRouteTree = resolve("src/routeTree.gen.ts");
const forbidden = "provider-spike";
const matches = [];

async function scan(path) {
  const entries = await readdir(path, { withFileTypes: true });
  await Promise.all(
    entries.map(async (entry) => {
      const entryPath = resolve(path, entry.name);
      if (entry.isDirectory()) {
        await scan(entryPath);
      } else if ((await readFile(entryPath)).includes(Buffer.from(forbidden))) {
        matches.push(entryPath);
      }
    }),
  );
}

await scan(outputDirectory);
if ((await readFile(generatedRouteTree)).includes(Buffer.from(forbidden))) {
  matches.push(generatedRouteTree);
}

if (matches.length > 0) {
  console.error(`Found "${forbidden}" in production output:`);
  for (const match of matches) console.error(`- ${match}`);
  process.exitCode = 1;
} else {
  console.log('Production output and generated route tree contain no "provider-spike" matches.');
}
