// 统一构建流程入口：node scripts/pipeline.js <predev|prebuild|postbuild|postsubmit|submit>
const path = require("path");
const { spawn } = require("child_process");

const ROOT_DIR = path.join(__dirname, "..");

function runScript(script, args = []) {
  const scriptPath = path.join(__dirname, script);
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [scriptPath, ...args], {
      cwd: ROOT_DIR,
      stdio: ["ignore", "pipe", "pipe"],
    });

    let output = "";
    child.stdout.on("data", (chunk) => {
      output += chunk;
    });
    child.stderr.on("data", (chunk) => {
      output += chunk;
    });
    child.on("error", reject);
    child.on("close", (code) => {
      if (output) {
        process.stdout.write(output.endsWith("\n") ? output : `${output}\n`);
      }
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`${script} exited with code ${code}`));
      }
    });
  });
}

const TASKS = {
  async prebuild() {
    // 先生成构建环境变量，其余任务再并行执行
    await runScript("generate-build-env.js");
    await Promise.all([
      runScript("generate-festival-dates.js"),
      runScript("redirects.js"),
      runScript("generate-search-index.js"),
      runScript("generate-friends.js"),
    ]);
  },

  async predev() {
    await runScript("generate-build-env.js");
    await Promise.all([
      runScript("generate-festival-dates.js"),
      runScript("redirects.js"),
      runScript("generate-search-index.js"),
      runScript("generate-friends.js", ["--dev"]),
      runScript("copy-assets.js", ["--dev"]),
      runScript("lib/rss-generator.js", ["--out", "public"]),
    ]);
  },

  async postbuild() {
    await Promise.all([
      runScript("copy-assets.js"),
      runScript("lib/rss-generator.js", ["--out", "output"]),
      runScript("generate-sitemap.js"),
      runScript("generate-verification.js"),
    ]);
  },

  async postsubmit() {
    await runScript("generate-sitemap.js");
    await runScript("submit-indexnow.js");
  },

  async submit() {
    await runScript("submit-indexnow.js");
  },
};

const command = process.argv[2];

if (!command || !TASKS[command]) {
  console.error(
    `Usage: node scripts/pipeline.js <${Object.keys(TASKS).join("|")}>`,
  );
  process.exit(1);
}

TASKS[command]().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
