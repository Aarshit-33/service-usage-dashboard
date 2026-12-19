import source from "@/data/service-usage.json";
import { normalize } from "@/lib/normalize";

// The snapshot is immutable, so Pages can serve the same response at build time.
export const dynamic = "force-static";
const snapshot = normalize(source);

export function GET() {
  return Response.json(snapshot);
}
