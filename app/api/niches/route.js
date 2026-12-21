import fs from "fs";
import path from "path";

export const dynamic = "force-dynamic";

export async function GET() {
  const file = path.join(process.cwd(), "data", "niches.json");
  const json = JSON.parse(fs.readFileSync(file, "utf-8"));
  return Response.json(json);
}
