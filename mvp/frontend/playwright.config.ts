import { defineConfig } from "@playwright/test";

// End-to-end tests drive the real UI against the real FastAPI backend.
// Starts both servers unless they are already running (e.g. via start.bat).
export default defineConfig({
  testDir: "e2e",
  workers: 1, // tests share the backend's in-memory state
  timeout: 60_000,
  use: { baseURL: "http://localhost:3001", channel: "msedge", trace: "retain-on-failure" },
  webServer: [
    {
      command: ".venv\\Scripts\\python.exe -m uvicorn main:app --port 8000",
      cwd: "../backend",
      url: "http://localhost:8000/api/health",
      reuseExistingServer: true,
    },
    { command: "npx next dev -p 3001", url: "http://localhost:3001", reuseExistingServer: true, timeout: 120_000 },
  ],
});
