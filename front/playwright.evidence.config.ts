import { defineConfig } from "@playwright/test";
import base from "./playwright.config";

export default defineConfig({
  ...base,
  testDir: "./evidence",
  timeout: 60_000,
  workers: 2,
  reporter: "list",
  projects: base.projects?.filter(({ name }) => name === "desktop"),
});
