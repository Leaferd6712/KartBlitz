import { preview } from "vite";
import { chromium } from "playwright";
const app = await preview({
  preview: { host: "127.0.0.1", port: 4181, strictPort: true },
});
try {
  const browser = await chromium.launch({
    args: process.argv.includes("--uncapped")
      ? ["--disable-frame-rate-limit", "--disable-gpu-vsync"]
      : [],
    channel: process.platform === "win32" ? "msedge" : undefined,
  });
  try {
    for (const count of process.argv.includes("--race")
      ? [12, 22]
      : [0, 12, 22]) {
      const page = await browser.newPage({
        viewport:
          count === 12
            ? { width: 1280, height: 720 }
            : { width: 1920, height: 1080 },
      });
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("console", (m) => {
        if (m.type() === "error") errors.push(m.text());
      });
      if (count)
        await page.goto(
          "http://127.0.0.1:4181/?grid=" +
            count +
            (process.argv.includes("--race") ? "&race" : ""),
        );
      else
        await page.setContent(
          '<canvas width="1920" height="1080"></canvas><output>Control</output>',
        );
      await page.locator("output").waitFor();
      const stats = await page.evaluate(
        async (seconds) => {
          const ctx = document.querySelector("canvas").getContext("webgl2");
          const gl = ctx.getExtension("WEBGL_debug_renderer_info");
          const adapter = gl
            ? ctx.getParameter(gl.UNMASKED_RENDERER_WEBGL)
            : "Unknown";
          const next = () =>
            new Promise((resolve) => requestAnimationFrame(resolve));
          const first = await next();
          while ((await next()) - first < 5000) {}
          const start = await next();
          let now = start;
          const times = [];
          while (now - start < seconds * 1000) {
            const last = now;
            now = await next();
            times.push(now - last);
          }
          if (ctx.isContextLost()) throw new Error("Lost WebGL context");
          times.sort((a, b) => a - b);
          const p = (q) => times[Math.floor(q * times.length)];
          return {
            adapter,
            width: ctx.drawingBufferWidth,
            height: ctx.drawingBufferHeight,
            frames: times.length,
            seconds: (now - start) / 1000,
            avgFPS: (times.length * 1000) / (now - start),
            median: p(0.5),
            p95: p(0.95),
            p99: p(0.99),
            slowest: times.at(-1),
            stalls: times.filter((t) => t > 50).length,
          };
        },
        Number(process.argv[2] || 30),
      );
      if (errors.length) throw new Error(errors.join("\n"));
      console.log(JSON.stringify({ count, ...stats }));
      await page.close();
    }
  } finally {
    await browser.close();
  }
} finally {
  app.httpServer.close();
}
