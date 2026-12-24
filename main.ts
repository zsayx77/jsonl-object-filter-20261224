// JSONL object filter.
//
// Grader contract (competition rules): started with no argument, read the
// single /input/<id>.in file and write /output/<id>.out. The original brief
// (one path argument, result on stdout) is also supported when an argument
// is given, so the same program satisfies both descriptions.
//
// A line ends only at LF (0x0A). A CR before an LF is part of the line and
// is preserved; a last line without LF is still a line; a file ending in LF
// has no extra line after it; an empty file has no lines.
//
// A line passes iff it parses per RFC 8259 as a single JSON value whose top
// level is an object. Passing lines are emitted as their original bytes
// followed by one LF, never reformatted. Work is done on Buffers so the
// original bytes survive untouched; only the parse step decodes UTF-8
// (every input file is valid UTF-8).
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const LF = 0x0a;
const LF_BUFFER = Buffer.from([LF]);

function filterBytes(input: Buffer): Buffer {
  const kept: Buffer[] = [];
  let start = 0;
  while (start < input.length) {
    const lfIndex = input.indexOf(LF, start);
    const end = lfIndex === -1 ? input.length : lfIndex;
    const line = input.subarray(start, end);
    if (isJsonObjectLine(line)) {
      kept.push(line, LF_BUFFER);
    }
    if (lfIndex === -1) break;
    start = lfIndex + 1;
  }
  return Buffer.concat(kept);
}

function isJsonObjectLine(line: Buffer): boolean {
  let value: unknown;
  try {
    value = JSON.parse(line.toString("utf8"));
  } catch {
    return false;
  }
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function main(): void {
  const argPath = process.argv[2];
  if (argPath !== undefined) {
    process.stdout.write(filterBytes(readFileSync(argPath)));
    return;
  }
  const inputDir = "/input";
  const outputDir = "/output";
  const names = readdirSync(inputDir).filter((name) => name.endsWith(".in"));
  mkdirSync(outputDir, { recursive: true });
  for (const name of names) {
    const id = name.slice(0, -".in".length);
    const data = readFileSync(join(inputDir, name));
    writeFileSync(join(outputDir, `${id}.out`), filterBytes(data));
  }
}

main();
