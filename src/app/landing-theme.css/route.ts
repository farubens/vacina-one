import { readFile } from "node:fs/promises";
import { join } from "node:path";

export const dynamic = "force-static";

// Share the original landing page styles with the standalone campaign pages.
export async function GET() {
  const css = await readFile(join(process.cwd(), "src/app/globals.css"), "utf8");
  return new Response(css, { headers: { "Content-Type": "text/css; charset=utf-8" } });
}
