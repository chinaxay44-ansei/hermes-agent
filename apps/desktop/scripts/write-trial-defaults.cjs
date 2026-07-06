"use strict"

const fs = require("fs")
const path = require("path")

const DESKTOP_ROOT = path.resolve(__dirname, "..")
const OUT_DIR = path.join(DESKTOP_ROOT, "build")
const OUT_FILE = path.join(OUT_DIR, "trial-defaults.json")

function main() {
  const deepseekApiKey = String(process.env.LINGXI_TRIAL_DEEPSEEK_API_KEY || "").trim()
  const payload = deepseekApiKey ? { deepseekApiKey } : {}

  fs.mkdirSync(OUT_DIR, { recursive: true })
  fs.writeFileSync(OUT_FILE, JSON.stringify(payload, null, 2) + "\n", "utf8")

  console.log(
    "[write-trial-defaults] wrote " +
      path.relative(path.resolve(DESKTOP_ROOT, "..", ".."), OUT_FILE) +
      (deepseekApiKey ? " with DeepSeek trial default" : " without trial defaults")
  )
}

main()
