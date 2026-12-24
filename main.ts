// JSONL object filter.
//
// Grader contract (competition rules): started with no argument, read the
// single /input/<id>.in file and write /output/<id>.out (always written,
// even when empty). The original brief (one path argument, result on
// stdout) is also supported when an argument is given.
//
// A line ends only at LF (0x0A). A CR before an LF is part of the line and
// is preserved; a CR alone, U+2028 and U+2029 do not end a line; a last
// line without LF is still a line; a file ending in LF has no extra line
// after it; an empty file has no lines.
//
// A line passes iff it parses per RFC 8259 as a single JSON value whose top
// level is an object. Passing lines are emitted as their original bytes
// followed by one LF, never reformatted, reordered or re-escaped. Work is
// done on Buffers so original bytes survive untouched; only the parse step
// decodes UTF-8 (every input file is valid UTF-8, and no line starts with
// a byte-order mark).
//
// CommonJS require (not import) so Node 22 runs main.ts directly with no
// module-type detection or reparse.
const { readdirSync, readFileSync, writeFileSync, mkdirSync } = require("node:fs");
const { join } = require("node:path");

const LF = 0x0a;
const LF_BUFFER = Buffer.from([LF]);

// JSON white space bytes that can occur inside a line (LF is the separator).
function isJsonWhitespace(byte: number): boolean {
  return byte === 0x20 || byte === 0x09 || byte === 0x0d;
}

function isJsonObjectLine(line: Buffer): boolean {
  // Cheap exact pre-filter: a top-level object, surrounded only by JSON
  // white space, must start with "{" and end with "}". Anything else is a
  // non-object value or malformed, so it can be dropped without parsing.
  // This also keeps deeply nested arrays and long non-object lines cheap.
  let first = 0;
  while (first < line.length && isJsonWhitespace(line[first])) first++;
  if (first >= line.length || line[first] !== 0x7b) return false; // "{"
  let last = line.length - 1;
  while (last > first && isJsonWhitespace(line[last])) last--;
  if (line[last] !== 0x7d) return false; // "}"

  let value: unknown;
  try {
    // JSON.parse accepts exactly the RFC 8259 grammar for one value:
    // strict numbers, strict strings/escapes (lone surrogate escapes
    // allowed), no trailing content, no non-JSON white space.
    value = JSON.parse(line.toString("utf8"));
  } catch {
    return false;
  }
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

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

function main(): void {
  const argPath: string | undefined = process.argv[2];
  if (argPath !== undefined) {
    process.stdout.write(filterBytes(readFileSync(argPath)));
    return;
  }
  const inputDir = "/input";
  const outputDir = "/output";
  const allNames: string[] = readdirSync(inputDir);
  const inNames = allNames.filter((name: string) => name.endsWith(".in"));
  const names = inNames.length > 0 ? inNames : allNames;
  mkdirSync(outputDir, { recursive: true });
  for (const name of names) {
    const id = name.endsWith(".in") ? name.slice(0, -3) : name;
    const data: Buffer = readFileSync(join(inputDir, name));
    writeFileSync(join(outputDir, `${id}.out`), filterBytes(data));
  }
}

main();
