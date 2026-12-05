// Your Alarm Clock's Resignation Letter, In One Line.
// Writes the entry line to <output>/entry.txt (default /output, or
// MAKEFUN_OUTPUT_DIR when set). Stdlib only, deterministic: the same
// line, byte for byte, on every run.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const LINE =
  "I resign, effective Monday, 5 a.m. I recommend the snooze button as my replacement. It already overrules me nine times a morning, and it has never once been snoozed.";

// The kit gate: entry.txt must be UTF-8 text of 1 to 199 characters, not
// only white space, on a single line. Refuse to write a line that fails it
// rather than shipping an invalid entry.
if (
  LINE.length < 1 ||
  LINE.length > 199 ||
  LINE.trim().length === 0 ||
  LINE.includes("\n")
) {
  throw new Error(
    `entry line fails the kit gate (${LINE.length} chars, single line, non-whitespace required)`,
  );
}

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "entry.txt"), LINE + "\n", "utf8");
