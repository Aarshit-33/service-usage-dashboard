import source from "@/data/service-usage.json";
import { normalize } from "@/lib/normalize";

// The bundled snapshot is immutable, so validate it once per server instance.
const snapshot = normalize(source);

export function GET() {
  return Response.json(snapshot);
}
