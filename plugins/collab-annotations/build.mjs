// Author: Antigravity | Date: 2026-12-06 | Tool created by Antigravity
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const projectDir = path.dirname(fileURLToPath(import.meta.url));
const toolchainDir = process.env.OBSIDIAN_TOOLCHAIN_DIR
  ? path.resolve(process.env.OBSIDIAN_TOOLCHAIN_DIR)
  : fs.existsSync(path.join(projectDir, "node_modules"))
    ? projectDir
    : path.resolve(projectDir, "..", "..");

const require = createRequire(path.join(toolchainDir, "package.json"));
const esbuild = require("esbuild");
const typecheckOnly = process.argv.includes("--typecheck");

if (typecheckOnly || process.argv.includes("--check")) {
  const tscBin = path.join(toolchainDir, "node_modules", "typescript", "bin", "tsc");
  const args = [tscBin, "--noEmit", "-p", path.join(projectDir, "tsconfig.json")];
  if (toolchainDir !== projectDir) {
    const nm = path.join(toolchainDir, "node_modules").replace(/\\/g, "/");
    // Pass compiler options via temporary in-memory check using tsconfig extends? Use CLI flags for typeRoots + module paths
    const tmpCfg = path.join(toolchainDir, `.tsconfig-${path.basename(projectDir)}.json`);
    const baseCfg = JSON.parse(fs.readFileSync(path.join(projectDir, "tsconfig.json"), "utf8"));
    baseCfg.compilerOptions = {
      ...baseCfg.compilerOptions,
      typeRoots: [`${nm}/@types`],
      paths: {
        obsidian: [`${nm}/obsidian/obsidian.d.ts`],
        "@codemirror/view": [`${nm}/@codemirror/view/dist/index.d.ts`],
        "@codemirror/state": [`${nm}/@codemirror/state/dist/index.d.ts`],
      },
    };
    baseCfg.include = [path.join(projectDir, "src", "**", "*.ts").replace(/\\/g, "/")];
    fs.writeFileSync(tmpCfg, JSON.stringify(baseCfg, null, 2), "utf8");
    const res = spawnSync(process.execPath, [tscBin, "--noEmit", "-p", tmpCfg], { stdio: "inherit" });
    try {
      fs.unlinkSync(tmpCfg);
    } catch {
      // ignore cleanup error
    }
    if (res.status !== 0) process.exit(res.status ?? 1);
  } else {
    const res = spawnSync(process.execPath, args, { stdio: "inherit" });
    if (res.status !== 0) process.exit(res.status ?? 1);
  }
  if (typecheckOnly) {
    console.log("TypeScript typecheck passed.");
    process.exit(0);
  }
}

await esbuild.build({
  entryPoints: [path.join(projectDir, "src", "main.ts")],
  bundle: true,
  external: [
    "obsidian",
    "electron",
    "@codemirror/autocomplete",
    "@codemirror/collab",
    "@codemirror/commands",
    "@codemirror/language",
    "@codemirror/lint",
    "@codemirror/search",
    "@codemirror/state",
    "@codemirror/view",
    "@lezer/common",
    "@lezer/highlight",
    "@lezer/lr",
    "node:http",
    "node:https",
    "node:child_process",
    "node:path",
    "node:fs",
    "node:timers",
    "http",
    "https",
    "child_process",
    "path",
    "fs",
  ],
  format: "cjs",
  target: "es2022",
  logLevel: "info",
  sourcemap: false,
  treeShaking: true,
  outfile: path.join(projectDir, "main.js"),
  banner: {
    js: "/* Collab Annotations & Agent Replies v2.0.0 | Built by Antigravity */",
  },
});

console.log("Built collab-annotations main.js successfully.");
