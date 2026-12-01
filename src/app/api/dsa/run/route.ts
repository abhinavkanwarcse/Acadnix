import { NextRequest, NextResponse } from "next/server";
import { execFile, spawn } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

const MAX_CODE_BYTES = 50_000;
const MAX_OUTPUT_CHARS = 32_000;
const COMPILE_TIMEOUT_MS = 8_000;
const RUN_TIMEOUT_MS = 3_000;

interface RunRequestBody {
  language?: string;
  code?: string;
  stdin?: string;
}

interface RunResult {
  ok: boolean;
  stage: "compile" | "run";
  stdout: string;
  stderr: string;
  exitCode: number | null;
  ms: number;
  runner: "local-g++" | "wandbox";
}

function truncateOutput(text: string): string {
  if (text.length <= MAX_OUTPUT_CHARS) return text;
  return `${text.slice(0, MAX_OUTPUT_CHARS)}\n... [output truncated]`;
}

async function runWithLocalGpp(code: string, stdin: string): Promise<RunResult> {
  const tempDir = await mkdtemp(path.join(os.tmpdir(), "acadnix-cpp-"));
  const sourcePath = path.join(tempDir, "main.cpp");
  const binaryName = process.platform === "win32" ? "main.exe" : "main";
  const binaryPath = path.join(tempDir, binaryName);

  try {
    await writeFile(sourcePath, code, "utf8");

    try {
      await execFileAsync(
        "g++",
        ["-std=c++20", "-O2", sourcePath, "-o", binaryPath],
        { timeout: COMPILE_TIMEOUT_MS, maxBuffer: 1024 * 1024 }
      );
    } catch (err: unknown) {
      const e = err as { code?: string; stderr?: string; stdout?: string; message?: string };
      if (e.code === "ENOENT") {
        throw err;
      }
      return {
        ok: false,
        stage: "compile",
        stdout: truncateOutput(e.stdout || ""),
        stderr: truncateOutput(e.stderr || e.message || "Compilation failed."),
        exitCode: 1,
        ms: 0,
        runner: "local-g++",
      };
    }

    const startedAt = performance.now();
    return await new Promise<RunResult>((resolve) => {
      const child = spawn(binaryPath, [], { cwd: tempDir, stdio: ["pipe", "pipe", "pipe"] });
      let stdout = "";
      let stderr = "";
      let timedOut = false;

      const timer = setTimeout(() => {
        timedOut = true;
        child.kill("SIGKILL");
      }, RUN_TIMEOUT_MS);

      child.stdout.on("data", (chunk: Buffer) => {
        if (stdout.length < MAX_OUTPUT_CHARS) {
          stdout += chunk.toString("utf8");
        }
      });

      child.stderr.on("data", (chunk: Buffer) => {
        if (stderr.length < MAX_OUTPUT_CHARS) {
          stderr += chunk.toString("utf8");
        }
      });

      child.on("error", (err) => {
        clearTimeout(timer);
        resolve({
          ok: false,
          stage: "run",
          stdout: truncateOutput(stdout),
          stderr: truncateOutput(err.message),
          exitCode: 1,
          ms: Math.round(performance.now() - startedAt),
          runner: "local-g++",
        });
      });

      child.on("close", (exitCode) => {
        clearTimeout(timer);
        const ms = Math.round(performance.now() - startedAt);
        if (timedOut) {
          resolve({
            ok: false,
            stage: "run",
            stdout: truncateOutput(stdout),
            stderr: `Execution timed out after ${RUN_TIMEOUT_MS}ms (possible infinite loop).`,
            exitCode: null,
            ms,
            runner: "local-g++",
          });
          return;
        }
        resolve({
          ok: exitCode === 0,
          stage: "run",
          stdout: truncateOutput(stdout),
          stderr: truncateOutput(stderr),
          exitCode,
          ms,
          runner: "local-g++",
        });
      });

      if (stdin) {
        child.stdin.write(stdin);
      }
      child.stdin.end();
    });
  } finally {
    await rm(tempDir, { recursive: true, force: true }).catch(() => {});
  }
}

async function runWithWandbox(code: string, stdin: string): Promise<RunResult> {
  const startedAt = performance.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12_000);

  try {
    const res = await fetch("https://wandbox.org/api/compile.json", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        compiler: "gcc-head",
        options: "c++20",
        code,
        stdin,
      }),
      signal: controller.signal,
    });

    if (!res.ok) {
      throw new Error(`Compiler service returned HTTP ${res.status}`);
    }

    const data = (await res.json()) as {
      status?: string;
      signal?: string;
      compiler_error?: string;
      compiler_output?: string;
      program_output?: string;
      program_error?: string;
    };

    const ms = Math.round(performance.now() - startedAt);
    const compileErr = (data.compiler_error || data.compiler_output || "").trim();
    if (compileErr && !data.program_output && data.status !== "0") {
      return {
        ok: false,
        stage: "compile",
        stdout: "",
        stderr: truncateOutput(compileErr),
        exitCode: 1,
        ms,
        runner: "wandbox",
      };
    }

    const exitCode = data.status !== undefined ? Number(data.status) : null;
    const signalNote = data.signal ? `\nTerminated by signal: ${data.signal}` : "";
    const stderr = `${data.program_error || ""}${signalNote}`.trim();

    return {
      ok: exitCode === 0 && !data.signal,
      stage: "run",
      stdout: truncateOutput(data.program_output || ""),
      stderr: truncateOutput(stderr),
      exitCode: Number.isNaN(exitCode) ? null : exitCode,
      ms,
      runner: "wandbox",
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as RunRequestBody;
    const language = body.language?.trim().toLowerCase();
    const code = typeof body.code === "string" ? body.code : "";
    const stdin = typeof body.stdin === "string" ? body.stdin : "";

    if (language !== "cpp") {
      return NextResponse.json(
        { error: "Only C++ execution is supported by this endpoint." },
        { status: 400 }
      );
    }

    if (!code.trim()) {
      return NextResponse.json({ error: "Code cannot be empty." }, { status: 400 });
    }

    if (Buffer.byteLength(code, "utf8") > MAX_CODE_BYTES) {
      return NextResponse.json(
        { error: "Code exceeds maximum allowed size (50 KB)." },
        { status: 400 }
      );
    }

    try {
      const localResult = await runWithLocalGpp(code, stdin);
      return NextResponse.json(localResult);
    } catch (err: unknown) {
      const e = err as { code?: string };
      if (e.code !== "ENOENT") {
        throw err;
      }
      const remoteResult = await runWithWandbox(code, stdin);
      return NextResponse.json(remoteResult);
    }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to execute C++ code.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
