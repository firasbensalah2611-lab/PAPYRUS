import { isCron } from "@/lib/cron";
import { dispatch } from "@/lib/notify";

export const maxDuration = 60;
/** Retries messages that failed or were interrupted. New ones are normally sent right after the order action. */
export async function GET(req: Request) {
  if (!isCron(req)) return new Response("Unauthorized", { status: 401 });
  return Response.json(await dispatch(50));
}
