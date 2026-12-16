// Prova de consumo antes de publicar: confere a dist e instala o tarball em dois projetos
// descartáveis, um ESM e um CommonJS (como o Experience). Sai com código 1 no primeiro erro.
import { execSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");

function fail(message) {
  console.error(`smoke: ${message}`);
  process.exit(1);
}

function run(command, cwd) {
  try {
    return execSync(command, { cwd, encoding: "utf8", stdio: "pipe" });
  } catch (error) {
    fail(`"${command}" falhou em ${cwd}\n${error.stdout ?? ""}${error.stderr ?? ""}`);
  }
}

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? walk(join(dir, entry.name)) : [join(dir, entry.name)],
  );
}

// 1. A dist: jose embutido (nenhum import dele), tipos sem jose, JSX de produção, licença, sem testes.
if (!existsSync(dist)) fail("rode o build antes (pnpm build)");
const files = walk(dist);
for (const file of files) {
  const content = readFileSync(file, "utf8");
  // Só imports contam: um comentário pode citar o jose.
  const importsJose = /from\s*["']jose["']|import\(\s*["']jose["']\s*\)/.test(content);
  if (file.endsWith(".js") && importsJose) fail(`${file} importa o jose: ele deveria estar embutido`);
  if (file.endsWith(".d.ts") && importsJose) fail(`${file} importa tipos do jose: o app não tem o jose instalado`);
  if (/\.test\.|test-utils/.test(file)) fail(`${file} é de teste e não deveria estar na dist`);
}
if (!readFileSync(join(dist, "react.js"), "utf8").includes('"react/jsx-runtime"'))
  fail("dist/react.js não importa react/jsx-runtime");
if (!existsSync(join(dist, "jose.LICENSE.md"))) fail("falta dist/jose.LICENSE.md (licença do código embutido)");
console.log("smoke: dist ok");

// 2. O tarball, igual ao que vai para o registry.
const tmp = mkdtempSync(join(tmpdir(), "sondohub-smoke-"));
run(`pnpm pack --pack-destination "${tmp}"`, root);
const tarball = join(tmp, readdirSync(tmp).find((name) => name.endsWith(".tgz")));

// 3 a 5. Um projeto por modo. main() assíncrona, sem top-level await, para servir aos dois.
const index = `import { createSondohub } from "@techlab-sp/sondohub/server";
import { createTestHub } from "@techlab-sp/sondohub/testing";
import type { SondoUser } from "@techlab-sp/sondohub";
import type { SondoAuth } from "@techlab-sp/sondohub/client";

export type Checked = SondoAuth;

async function main() {
  const hubUrl = "http://hub.test";
  const hub = await createTestHub({ hubUrl, audience: "smoke" });
  const sondo = createSondohub({ audience: "smoke", hubUrl, jwks: hub.jwks });
  const user: SondoUser = await sondo.verifyToken(await hub.signToken());
  if (user.level !== 1) throw new Error("smoke: usuário errado");
  console.log("smoke ok");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
`;

for (const mode of ["esm", "cjs"]) {
  const dir = join(tmp, mode);
  mkdirSync(dir);
  const pkg = { name: `smoke-${mode}`, private: true, ...(mode === "esm" ? { type: "module" } : {}) };
  writeFileSync(join(dir, "package.json"), JSON.stringify(pkg));
  writeFileSync(
    join(dir, "tsconfig.json"),
    JSON.stringify({
      compilerOptions: {
        module: "nodenext",
        moduleResolution: "nodenext",
        target: "es2023",
        strict: true,
        skipLibCheck: false, // valida os .d.ts publicados
        outDir: "dist",
        types: ["node"],
      },
      include: ["index.ts"],
    }),
  );
  writeFileSync(join(dir, "index.ts"), index);

  const deps = [tarball, "typescript@~6.0.3", "@types/node@^24", "@types/express@^5"];
  if (mode === "cjs") deps.push("ts-node@^10.9.2");
  run(`npm install --no-audit --no-fund ${deps.map((dep) => `"${dep}"`).join(" ")}`, dir);

  run("npx tsc -p .", dir);
  const checks = [["node", "node dist/index.js"]];
  if (mode === "cjs") checks.push(["ts-node", "npx ts-node index.ts"]);
  for (const [label, command] of checks) {
    const output = run(command, dir);
    if (!output.includes("smoke ok")) fail(`${mode}/${label} não imprimiu "smoke ok":\n${output}`);
    console.log(`smoke ok (${mode}: tsc + ${label}, Node ${process.version})`);
  }
}

rmSync(tmp, { recursive: true, force: true });
console.log("smoke: tudo ok");
