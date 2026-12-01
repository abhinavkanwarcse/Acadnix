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

type SupportedLanguage = "cpp" | "python" | "java";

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
  runner: string;
}

function truncateOutput(text: string): string {
  if (text.length <= MAX_OUTPUT_CHARS) return text;
  return `${text.slice(0, MAX_OUTPUT_CHARS)}\n... [output truncated]`;
}

function spawnWithTimeout(
  cmd: string,
  args: string[],
  cwd: string,
  stdin: string,
  runner: string
): Promise<RunResult> {
  const startedAt = performance.now();
  return new Promise<RunResult>((resolve, reject) => {
    const child = spawn(cmd, args, { cwd, stdio: ["pipe", "pipe", "pipe"] });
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

    child.on("error", (err: NodeJS.ErrnoException) => {
      clearTimeout(timer);
      if (err.code === "ENOENT") {
        reject(err);
        return;
      }
      resolve({
        ok: false,
        stage: "run",
        stdout: truncateOutput(stdout),
        stderr: truncateOutput(err.message),
        exitCode: 1,
        ms: Math.round(performance.now() - startedAt),
        runner,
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
          runner,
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
        runner,
      });
    });

    if (stdin) {
      child.stdin.write(stdin);
    }
    child.stdin.end();
  });
}

async function runWithLocalCompiler(
  language: SupportedLanguage,
  code: string,
  stdin: string
): Promise<RunResult> {
  const tempDir = await mkdtemp(path.join(os.tmpdir(), `acadnix-${language}-`));

  try {
    if (language === "python") {
      const scriptPath = path.join(tempDir, "main.py");
      await writeFile(scriptPath, code, "utf8");
      try {
        return await spawnWithTimeout("python", [scriptPath], tempDir, stdin, "local-python");
      } catch (err: unknown) {
        const e = err as { code?: string };
        if (e.code === "ENOENT") {
          return await spawnWithTimeout("python3", [scriptPath], tempDir, stdin, "local-python3");
        }
        throw err;
      }
    }

    if (language === "java") {
      const classMatch = code.match(/public\s+class\s+([A-Za-z_][A-Za-z0-9_]*)/);
      const className = classMatch?.[1] || "Main";
      const sourcePath = path.join(tempDir, `${className}.java`);
      await writeFile(sourcePath, code, "utf8");

      try {
        await execFileAsync("javac", [sourcePath], {
          cwd: tempDir,
          timeout: COMPILE_TIMEOUT_MS,
          maxBuffer: 1024 * 1024,
        });
      } catch (err: unknown) {
        const e = err as { code?: string; stderr?: string; stdout?: string; message?: string };
        if (e.code === "ENOENT") throw err;
        return {
          ok: false,
          stage: "compile",
          stdout: truncateOutput(e.stdout || ""),
          stderr: truncateOutput(e.stderr || e.message || "Java compilation failed."),
          exitCode: 1,
          ms: 0,
          runner: "local-javac",
        };
      }

      return await spawnWithTimeout("java", ["-cp", tempDir, className], tempDir, stdin, "local-java");
    }

    // C++20
    const sourcePath = path.join(tempDir, "main.cpp");
    const binaryName = process.platform === "win32" ? "main.exe" : "main";
    const binaryPath = path.join(tempDir, binaryName);
    await writeFile(sourcePath, code, "utf8");

    try {
      await execFileAsync(
        "g++",
        ["-std=c++20", "-O2", sourcePath, "-o", binaryPath],
        { timeout: COMPILE_TIMEOUT_MS, maxBuffer: 1024 * 1024 }
      );
    } catch (err: unknown) {
      const e = err as { code?: string; stderr?: string; stdout?: string; message?: string };
      if (e.code === "ENOENT") throw err;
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

    return await spawnWithTimeout(binaryPath, [], tempDir, stdin, "local-g++");
  } finally {
    await rm(tempDir, { recursive: true, force: true }).catch(() => {});
  }
}

const WANDBOX_COMPILERS: Record<SupportedLanguage, { compiler: string; options?: string }> = {
  cpp: { compiler: "gcc-head", options: "c++20" },
  python: { compiler: "cpython-3.14.10" },
  java: { compiler: "openjdk-jdk-22+36" },
};

async function runWithWandbox(
  language: SupportedLanguage,
  code: string,
  stdin: string
): Promise<RunResult> {
  const startedAt = performance.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12_000);
  const target = WANDBOX_COMPILERS[language];

  // Wandbox compiles Java into prog.java, so non-prog `public class` must be package-private
  const preparedCode =
    language === "java" ? code.replace(/\bpublic\s+class\s+(?!prog\b)/g, "class ") : code;

  try {
    const res = await fetch("https://wandbox.org/api/compile.json", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        compiler: target.compiler,
        ...(target.options ? { options: target.options } : {}),
        code: preparedCode,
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
        runner: `wandbox-${target.compiler}`,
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
      runner: `wandbox-${target.compiler}`,
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as RunRequestBody;
    const language = body.language?.trim().toLowerCase() as SupportedLanguage | undefined;
    const code = typeof body.code === "string" ? body.code : "";
    const stdin = typeof body.stdin === "string" ? body.stdin : "";

    if (language !== "cpp" && language !== "python" && language !== "java") {
      return NextResponse.json(
        { error: "Supported server-side languages: cpp, python, java." },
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
      const localResult = await runWithLocalCompiler(language, code, stdin);
      return NextResponse.json(localResult);
    } catch (err: unknown) {
      const e = err as { code?: string };
      if (e.code !== "ENOENT") {
        throw err;
      }
      const remoteResult = await runWithWandbox(language, code, stdin);
      return NextResponse.json(remoteResult);
    }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to execute code.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
