import { serveFile } from "@/features/media/storage";

export async function GET(request: Request, { params }: RouteContext<"/tep/[name]">) {
  return serveFile((await params).name, request.headers.get("range"));
}
