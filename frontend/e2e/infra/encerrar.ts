import { execSync } from "node:child_process";

/** Apaga o banco descartável do E2E (o Playwright já encerra backend e frontend). */
export default function encerrar() {
  try {
    execSync("docker rm -f pontoeixo-e2e", { stdio: "ignore" });
  } catch {
    // já não existia
  }
}
