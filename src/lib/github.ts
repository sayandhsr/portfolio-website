export interface GitHubSummary {
  configured: boolean;
  rateLimited: boolean;
  username: string | null;
  profileUrl: string | null;
  publicRepos: number | null;
  followers: number | null;
  topLanguages: Array<{ name: string; count: number }>;
  recentActivity: Array<{
    id: string;
    name: string;
    description: string | null;
    language: string | null;
    updatedAt: string;
    url: string;
  }>;
  fetchedAt: string;
  note: string;
}

interface GitHubUserResponse {
  login: string;
  html_url: string;
  public_repos: number;
  followers: number;
}

interface GitHubRepoResponse {
  id: number;
  name: string;
  description: string | null;
  language: string | null;
  updated_at: string;
  html_url: string;
  fork: boolean;
}

/**
 * Fetches public GitHub summary server-side with hourly Next.js revalidation.
 * Returns a clean fallback payload when GITHUB_USERNAME is not configured or rate-limited.
 */
export async function getGitHubSummary(): Promise<GitHubSummary> {
  const username = process.env.GITHUB_USERNAME?.trim() || "";
  const fetchedAt = new Date().toISOString();

  if (!username) {
    return {
      configured: false,
      rateLimited: false,
      username: null,
      profileUrl: null,
      publicRepos: null,
      followers: null,
      topLanguages: [],
      recentActivity: [],
      fetchedAt,
      note: "Set GITHUB_USERNAME in .env to enable live hourly-cached GitHub stats.",
    };
  }

  const headers: HeadersInit = {
    Accept: "application/vnd.github+json",
    "User-Agent": "sayandh-portfolio-v2",
  };

  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }

  try {
    const [userRes, reposRes] = await Promise.all([
      fetch(`https://api.github.com/users/${encodeURIComponent(username)}`, {
        headers,
        next: { revalidate: 3600 },
      }),
      fetch(
        `https://api.github.com/users/${encodeURIComponent(username)}/repos?sort=updated&per_page=20`,
        {
          headers,
          next: { revalidate: 3600 },
        }
      ),
    ]);

    if (userRes.status === 403 || reposRes.status === 403) {
      return {
        configured: true,
        rateLimited: true,
        username,
        profileUrl: `https://github.com/${username}`,
        publicRepos: null,
        followers: null,
        topLanguages: [],
        recentActivity: [],
        fetchedAt,
        note: "GitHub API rate limit reached. Showing fallback link; data retries hourly.",
      };
    }

    if (!userRes.ok || !reposRes.ok) {
      return {
        configured: true,
        rateLimited: false,
        username,
        profileUrl: `https://github.com/${username}`,
        publicRepos: null,
        followers: null,
        topLanguages: [],
        recentActivity: [],
        fetchedAt,
        note: `GitHub data temporarily unavailable (status ${userRes.status}/${reposRes.status}).`,
      };
    }

    const user = (await userRes.json()) as GitHubUserResponse;
    const repos = (await reposRes.json()) as GitHubRepoResponse[];

    const langCounts = new Map<string, number>();
    for (const repo of repos) {
      if (repo.fork || !repo.language) continue;
      langCounts.set(repo.language, (langCounts.get(repo.language) ?? 0) + 1);
    }

    const topLanguages = Array.from(langCounts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);

    const recentActivity = repos
      .filter((r) => !r.fork)
      .slice(0, 4)
      .map((r) => ({
        id: String(r.id),
        name: r.name,
        description: r.description,
        language: r.language,
        updatedAt: r.updated_at,
        url: r.html_url,
      }));

    return {
      configured: true,
      rateLimited: false,
      username: user.login,
      profileUrl: user.html_url,
      publicRepos: user.public_repos,
      followers: user.followers,
      topLanguages,
      recentActivity,
      fetchedAt,
      note: "Cached server-side and revalidated hourly.",
    };
  } catch {
    return {
      configured: true,
      rateLimited: false,
      username,
      profileUrl: `https://github.com/${username}`,
      publicRepos: null,
      followers: null,
      topLanguages: [],
      recentActivity: [],
      fetchedAt,
      note: "Could not reach GitHub right now. Fallback view active.",
    };
  }
}
