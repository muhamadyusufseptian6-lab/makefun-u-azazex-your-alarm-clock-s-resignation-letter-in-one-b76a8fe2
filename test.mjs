// TDD-lite tests for the alarm-clock resignation entry.
// Run: node test.mjs  (from the entry dir)
// Each test fails red until main.ts exists and satisfies the kit gate.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const entryDir = fileURLToPath(new URL(".", import.meta.url));
const mainTs = join(entryDir, "main.ts");

let passed = 0;
let failed = 0;
function check(name, ok, detail = "") {
  if (ok) {
    passed++;
    console.log(`PASS ${name}`);
  } else {
    failed++;
    console.log(`FAIL ${name}${detail ? " — " + detail : ""}`);
  }
}

function runMain(outDir) {
  return spawnSync("node", ["--experimental-strip-types", mainTs], {
    env: { ...process.env, MAKEFUN_OUTPUT_DIR: outDir },
    encoding: "utf8",
  });
}

// 1. main.ts exists
check("main.ts exists", existsSync(mainTs));

// 2. stdlib-only: no import outside node: builtins
if (existsSync(mainTs)) {
  const src = readFileSync(mainTs, "utf8");
  const imports = [...src.matchAll(/from\s+["']([^"']+)["']/g)].map((m) => m[1]);
  const requires = [...src.matchAll(/require\(\s*["']([^"']+)["']\s*\)/g)].map((m) => m[1]);
  const bad = [...imports, ...requires].filter((m) => !m.startsWith("node:"));
  check("stdlib-only imports", bad.length === 0, bad.join(", "));
  check("no Math.random / Date.now (determinism)", !/Math\.random|Date\.now\(\)/.test(src));
} else {
  check("stdlib-only imports", false, "main.ts missing");
  check("no Math.random / Date.now (determinism)", false, "main.ts missing");
}

// 3. run twice -> byte-identical entry.txt, gate 1-199 chars, single line, non-whitespace
const a = join(tmpdir(), "alarm-a");
const b = join(tmpdir(), "alarm-b");
for (const d of [a, b]) {
  rmSync(d, { recursive: true, force: true });
  mkdirSync(d, { recursive: true });
}
const ra = runMain(a);
const rb = runMain(b);
check("run 1 exits 0", ra.status === 0, ra.stderr.trim().slice(0, 200));
check("run 2 exits 0", rb.status === 0, rb.stderr.trim().slice(0, 200));
const fa = join(a, "entry.txt");
const fb = join(b, "entry.txt");
check("run 1 writes entry.txt", existsSync(fa));
check("run 2 writes entry.txt", existsSync(fb));
if (existsSync(fa) && existsSync(fb)) {
  const ta = readFileSync(fa);
  const tb = readFileSync(fb);
  check("determinism: byte-identical across runs", ta.equals(tb));
  const text = ta.toString("utf8");
  const line = text.replace(/\n$/, "");
  check("entry is 1-199 chars", line.length >= 1 && line.length <= 199, `${line.length} chars`);
  check("entry is not only whitespace", line.trim().length > 0);
  check("entry is a single line", !line.includes("\n"));
  check("entry has no em dash", !line.includes("—"));
  check("entry does not mention make.fun/bounty/entry/grading", !/make\.fun|bounty|grading|entry fee/i.test(line));
  console.log(`ENTRY (${line.length} chars): ${line}`);
}

// 4. output dir itself is kept (not deleted) after a run
check("output dir still exists after run", existsSync(a));

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
