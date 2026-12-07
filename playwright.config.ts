import { existsSync } from "node:fs";
import { loadEnvFile } from "node:process";
import { defineConfig } from "@playwright/test";
if (existsSync(".env.local")) loadEnvFile(".env.local");
const baseURL=process.env.TEST_APP_URL||"http://localhost:3000";
export default defineConfig({
  testDir:"tests/e2e",workers:1,timeout:60000,expect:{timeout:10000},
  use:{baseURL,reducedMotion:"reduce",trace:"retain-on-failure",launchOptions:existsSync("/usr/bin/chromium")?{executablePath:"/usr/bin/chromium"}:{}},
  webServer:{
    command:"npm run dev -- --port 3000",url:baseURL,reuseExistingServer:!process.env.CI,timeout:120000,
  },
});
