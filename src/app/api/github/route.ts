import { getGitHubSummary } from "@/lib/github";

export const revalidate = 3600;

export async function GET() {
  const summary = await getGitHubSummary();
  return Response.json(summary, {
    status: 200,
    headers: {
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
