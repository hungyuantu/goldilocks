import * as child_process from "node:child_process";
import * as crypto from "node:crypto";
import * as fs from "node:fs";

const OUT_DIR = "ref/en-us/lho";

process.chdir(`${import.meta.dirname}/../../..`);

const dump = execute();
// tex summarizes each underfull line as " \f aa-hed", where the leading space is the \hskip0pt
const data = dump.matchAll(/^ *\\f (.*)$/gm).reduce((text, match) => `${text}${match[1]}\n`, "");
const hash = crypto.hash("sha256", data);

fs.writeFileSync(`${OUT_DIR}/LHO-${hash.slice(0, 8)}`, preface(dump, hash) + data);

// helpers -----------------------------------------------------------------------------------------

function execute(): string {
  child_process.execFileSync(
    "tex",
    [
      "-ini",
      "-interaction=batchmode",
      "-halt-on-error",
      `-output-directory=${OUT_DIR}`,
      `${OUT_DIR}/dumpword.tex`,
    ],
    // a word's summary must stay on one log line for the regex to see it whole
    { env: { ...process.env, max_print_line: "100000" }, stdio: "ignore" },
  );
  return fs.readFileSync(`${OUT_DIR}/dumpword.log`, "latin1");
}

function preface(dump: string, hash: string): string {
  // biome-ignore lint/style/noNonNullAssertion: every tex log opens with this banner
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
