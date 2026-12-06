from datetime import datetime, timezone
from typing import Any, Dict, List, Tuple
import feedparser
import httpx

from app.core.config import get_settings

DEMO_SAMPLE_ITEMS: List[Dict[str, Any]] = [
    {
        "text": "The new open-source AI release dramatically improved inference speed and developer productivity.",
        "author": "demo_tech_wire",
        "url": None,
        "collected_at": None,
    },
    {
        "text": "Customers reported intermittent latency spikes during peak traffic hours today.",
        "author": "demo_ops_feed",
        "url": None,
        "collected_at": None,
    },
    {
        "text": "Quarterly engineering review scheduled for Friday morning with infrastructure team.",
        "author": "demo_team_notes",
        "url": None,
        "collected_at": None,
    },
    {
        "text": "I love how clean and responsive the new real-time analytics dashboard feels!",
        "author": "demo_user_feedback",
        "url": None,
        "collected_at": None,
    },
]


class LiveDataCollector:
    """
    Collects live text data ONLY from authorized public APIs, RSS feeds,
    and explicitly configured official social media APIs (YouTube, Reddit, X).
    Never scrapes restricted platforms. Clearly flags demo data when requested
    or when API credentials are unavailable.
    """

    def __init__(self):
        self.settings = get_settings()

    async def fetch(
        self, source_type: str, query_or_url: str, limit: int = 10
    ) -> Tuple[List[Dict[str, Any]], bool, str]:
        now = datetime.now(timezone.utc)

        if source_type == "rss":
            return await self._fetch_rss(query_or_url, limit, now)

        if source_type == "hackernews":
            return await self._fetch_hackernews(query_or_url, limit, now)

        if source_type == "youtube":
            if not self.settings.is_youtube_configured:
                return self._demo_fallback("YouTube Data API key not configured", limit, now)
            return await self._fetch_youtube(query_or_url, limit, now)

        if source_type == "reddit":
            if not self.settings.is_reddit_configured:
                return self._demo_fallback("Reddit API credentials not configured", limit, now)
            return await self._fetch_reddit(query_or_url, limit, now)

        if source_type == "x":
            if not self.settings.is_x_configured:
                return self._demo_fallback("X API Bearer Token not configured", limit, now)
            return await self._fetch_x(query_or_url, limit, now)

        if source_type == "demo":
            return self._demo_fallback("Explicitly requested Demo Mode", limit, now)

        raise ValueError(f"Unsupported source_type: {source_type}")

    def _demo_fallback(
        self, reason: str, limit: int, collected_at: datetime
    ) -> Tuple[List[Dict[str, Any]], bool, str]:
        items = []
        for idx, item in enumerate(DEMO_SAMPLE_ITEMS[:limit]):
            items.append({**item, "collected_at": collected_at, "author": f"{item['author']}_{idx + 1}"})
        return items, True, f"DEMO DATA ({reason}). Configure API keys in .env for live platform feeds."

    async def _fetch_rss(
        self, feed_url: str, limit: int, collected_at: datetime
    ) -> Tuple[List[Dict[str, Any]], bool, str]:
        async with httpx.AsyncClient(timeout=15.0, follow_redirects=True) as client:
            resp = await client.get(feed_url, headers={"User-Agent": self.settings.REDDIT_USER_AGENT})
            resp.raise_for_status()

        parsed = feedparser.parse(resp.text)
        items: List[Dict[str, Any]] = []
        for entry in parsed.entries[:limit]:
            title = getattr(entry, "title", "").strip()
            summary = getattr(entry, "summary", "").strip()
            text = f"{title}. {summary}".strip(" .") if summary else title
            if not text:
                continue
            items.append(
                {
                    "text": text[:2000],
                    "author": getattr(entry, "author", None) or parsed.feed.get("title", "RSS Feed"),
                    "url": getattr(entry, "link", None),
                    "collected_at": collected_at,
                }
            )
        return items, False, f"LIVE RSS FEED: Fetched {len(items)} items from {feed_url}"

    async def _fetch_hackernews(
        self, query: str, limit: int, collected_at: datetime
    ) -> Tuple[List[Dict[str, Any]], bool, str]:
        """Official public Hacker News Algolia Search API (no scraping, no auth required)."""
        url = "https://hn.algolia.com/api/v1/search_by_date"
        params = {"query": query, "tags": "story", "hitsPerPage": limit}
        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.get(url, params=params)
            resp.raise_for_status()
            data = resp.json()

        items: List[Dict[str, Any]] = []
        for hit in data.get("hits", [])[:limit]:
            title = (hit.get("title") or "").strip()
            if not title:
                continue
            items.append(
                {
                    "text": title,
                    "author": hit.get("author") or "hn_user",
                    "url": hit.get("url") or f"https://news.ycombinator.com/item?id={hit.get('objectID')}",
                    "collected_at": collected_at,
                }
            )
        return items, False, f"LIVE PUBLIC API (Hacker News): Fetched {len(items)} stories for '{query}'"

    async def _fetch_youtube(
        self, video_id_or_query: str, limit: int, collected_at: datetime
    ) -> Tuple[List[Dict[str, Any]], bool, str]:
        """Official YouTube Data API v3 commentThreads endpoint."""
        url = "https://www.googleapis.com/youtube/v3/commentThreads"
        params = {
            "part": "snippet",
            "videoId": video_id_or_query,
            "maxResults": min(limit, 50),
            "textFormat": "plainText",
            "key": self.settings.YOUTUBE_API_KEY,
        }
        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.get(url, params=params)
            if resp.status_code == 403 or resp.status_code == 429:
                raise RuntimeError(f"YouTube API quota/rate limit error ({resp.status_code})")
            resp.raise_for_status()
            data = resp.json()

        items: List[Dict[str, Any]] = []
        for thread in data.get("items", []):
            snippet = thread["snippet"]["topLevelComment"]["snippet"]
            items.append(
                {
                    "text": snippet.get("textDisplay", "")[:2000],
                    "author": snippet.get("authorDisplayName"),
                    "url": f"https://www.youtube.com/watch?v={video_id_or_query}",
                    "collected_at": collected_at,
                }
            )
        return items, False, f"LIVE YOUTUBE DATA API: Fetched {len(items)} comments"

    async def _fetch_reddit(
        self, subreddit_or_query: str, limit: int, collected_at: datetime
    ) -> Tuple[List[Dict[str, Any]], bool, str]:
        """Official Reddit OAuth2 API."""
        auth = httpx.BasicAuth(self.settings.REDDIT_CLIENT_ID, self.settings.REDDIT_CLIENT_SECRET)
        headers = {"User-Agent": self.settings.REDDIT_USER_AGENT}
        async with httpx.AsyncClient(timeout=15.0) as client:
            token_resp = await client.post(
                "https://www.reddit.com/api/v1/access_token",
                auth=auth,
                data={"grant_type": "client_credentials"},
                headers=headers,
            )
            token_resp.raise_for_status()
            token = token_resp.json()["access_token"]

            subreddit = subreddit_or_query.lstrip("r/").strip() or "technology"
            posts_resp = await client.get(
                f"https://oauth.reddit.com/r/{subreddit}/new",
                params={"limit": min(limit, 50)},
                headers={"Authorization": f"Bearer {token}", **headers},
            )
            posts_resp.raise_for_status()
            children = posts_resp.json().get("data", {}).get("children", [])

        items: List[Dict[str, Any]] = []
        for child in children:
            post = child.get("data", {})
            title = post.get("title", "").strip()
            selftext = post.get("selftext", "").strip()
            text = f"{title}. {selftext}".strip(" .") if selftext else title
            if not text:
                continue
            items.append(
                {
                    "text": text[:2000],
                    "author": post.get("author"),
                    "url": f"https://reddit.com{post.get('permalink', '')}",
                    "collected_at": collected_at,
                }
            )
        return items, False, f"LIVE REDDIT API: Fetched {len(items)} posts from r/{subreddit}"

    async def _fetch_x(
        self, query: str, limit: int, collected_at: datetime
    ) -> Tuple[List[Dict[str, Any]], bool, str]:
        """Official X (Twitter) API v2 recent search endpoint."""
        url = "https://api.twitter.com/2/tweets/search/recent"
        params = {"query": f"{query} -is:retweet", "max_results": max(10, min(limit, 50))}
        headers = {"Authorization": f"Bearer {self.settings.X_BEARER_TOKEN}"}
        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.get(url, params=params, headers=headers)
            if resp.status_code == 429:
                raise RuntimeError("X API rate limit exceeded (429)")
            resp.raise_for_status()
            data = resp.json()

        items: List[Dict[str, Any]] = []
        for tweet in data.get("data", [])[:limit]:
            items.append(
                {
                    "text": tweet.get("text", "")[:2000],
                    "author": tweet.get("author_id"),
                    "url": f"https://x.com/i/web/status/{tweet.get('id')}",
                    "collected_at": collected_at,
                }
            )
        return items, False, f"LIVE X API v2: Fetched {len(items)} posts for '{query}'"


live_collector = LiveDataCollector()
