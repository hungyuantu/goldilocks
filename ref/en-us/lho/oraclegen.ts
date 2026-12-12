import * as child_process from "node:child_process";
import * as crypto from "node:crypto";
import * as fs from "node:fs";

const DIR = import.meta.dirname;
// TeX resolves the ext/en-us paths in showword.tex against the repository root.
process.chdir(`${DIR}/../../..`);

const dump = execute();
// TeX logs each word as " \f aa-hed", where the space is \hskip0pt and \f comes from \noindent.
const body = dump.matchAll(/^ *\\f (.*)$/gm).reduce((text, match) => `${text}${match[1]}\n`, "");
const hash = crypto.hash("sha256", body);

fs.writeFileSync(`${DIR}/LHO-${hash.slice(0, 8)}`, preface(dump, hash) + body);

// helpers -----------------------------------------------------------------------------------------

function execute(): string {
  child_process.execFileSync(
    "tex",
    [
      "-ini",
      "-interaction=batchmode",
      "-halt-on-error",
      `-output-directory=${DIR}`,
      `${DIR}/showword.tex`,
    ],
    // A word's summary must stay on one log line for the regex to see it whole.
    { env: { ...process.env, max_print_line: "100000" }, stdio: "ignore" },
  );
  return fs.readFileSync(`${DIR}/showword.log`, "utf8");
}

function preface(dump: string, hash: string): string {
  // biome-ignore lint/style/noNonNullAssertion: Every TeX log opens with this banner.
  const engine = dump.match(/^This is TeX, Version (\S+ \([^)]+\))/)![1];
  return `
    ${"-".repeat(100)}
    Liang's Hyphenation Oracle (LHO)

    rights: Copyright (c) 2026 Hung-Yuan Tu (hytu); CC-BY-4.0 (creativecommons.org/licenses/by/4.0/)
    notice: Derived from hyph-utf8 and Moby Word II; see ext/en-us/NOTICE in the repository.
    locale: en-us (English, American spelling)
    source: github.com/hungyuantu/goldilocks
    engine: TeX ${engine}
    sha256: ${hash}
    ${"-".repeat(100)}
  `
    .replace(/^ +/gm, "")
    .trimStart();
}
