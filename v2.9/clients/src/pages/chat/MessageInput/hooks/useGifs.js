import { useState, useEffect, useCallback, useRef } from "react";

const GIPHY_KEY = import.meta.env?.VITE_GIPHY_API_KEY || "";
const PAGE_SIZE = 24;

export default function useGifs() {
  const [query, setQuery] = useState("");
  const [localGifs, setLocalGifs] = useState([]);
  const [onlineGifs, setOnlineGifs] = useState([]);

  const [loadingLocal, setLoadingLocal] = useState(true);
  const [loadingOnline, setLoadingOnline] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  const [hasMore, setHasMore] = useState(false);
  const [onlineExhausted, setOnlineExhausted] = useState(false);

  const allLocalRef = useRef([]);
  const offsetRef = useRef(0);

  // 1. Load local /gifs/manifest.json on mount
  useEffect(() => {
    let cancelled = false;

    fetch("/gifs/manifest.json")
      .then((res) => {
        if (!res.ok) throw new Error("Could not load local GIF manifest");
        return res.json();
      })
      .then((names) => {
        if (cancelled) return;
        const mapped = (Array.isArray(names) ? names : []).map((n) => ({
          id: `local-${n}`,
          name: n,
          label: n.replace(/\.[^/.]+$/, "").replace(/[-_]/g, " "),
          previewUrl: `/gifs/${n}`,
          url: `/gifs/${n}`,
          isLocal: true,
        }));
        allLocalRef.current = mapped;
        setLocalGifs(mapped);
      })
      .catch(() => {
        if (!cancelled) {
          allLocalRef.current = [];
          setLocalGifs([]);
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingLocal(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Filter local GIFs as user types
  useEffect(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      setLocalGifs(allLocalRef.current);
      return;
    }
    setLocalGifs(
      allLocalRef.current.filter(
        (g) =>
          g.label.toLowerCase().includes(q) || g.name.toLowerCase().includes(q)
      )
    );
  }, [query]);

  // Fetch one page from Giphy
  const fetchOnlinePage = useCallback(async (searchTerm, offset = 0) => {
    if (!GIPHY_KEY) {
      throw new Error("No API key configured");
    }

    const q = searchTerm.trim();
    const endpoint = q
      ? `https://api.giphy.com/v1/gifs/search?api_key=${GIPHY_KEY}&q=${encodeURIComponent(
          q
        )}&limit=${PAGE_SIZE}&offset=${offset}&rating=pg-13`
      : `https://api.giphy.com/v1/gifs/trending?api_key=${GIPHY_KEY}&limit=${PAGE_SIZE}&offset=${offset}&rating=pg-13`;

    const res = await fetch(endpoint);
    if (!res.ok) throw new Error("Failed to fetch online GIFs");
    const json = await res.json();

    const mapped = (json.data || []).map((item) => ({
      id: item.id,
      name: item.title || "GIF",
      label: item.title || "GIF",
      previewUrl:
        item.images?.fixed_height_small?.url ||
        item.images?.fixed_height?.url ||
        item.images?.original?.url,
      url: item.images?.downsized_medium?.url || item.images?.original?.url,
      isLocal: false,
    }));

    const total = json.pagination?.total_count ?? 0;
    return {
      items: mapped,
      moreAvailable: mapped.length > 0 && offset + mapped.length < total,
    };
  }, []);

  // 2. Debounced online fetch for Latest / Searched GIFs
  useEffect(() => {
    let cancelled = false;
    offsetRef.current = 0;
    setOnlineGifs([]);
    setOnlineExhausted(false);
    setHasMore(false);

    if (!GIPHY_KEY) {
      setLoadingOnline(false);
      setOnlineExhausted(true);
      return;
    }

    const timer = setTimeout(async () => {
      setLoadingOnline(true);
      try {
        const { items, moreAvailable } = await fetchOnlinePage(query, 0);
        if (cancelled) return;

        setOnlineGifs(items);
        offsetRef.current = items.length;
        setHasMore(moreAvailable);
        setOnlineExhausted(!moreAvailable);
      } catch {
        if (!cancelled) {
          setOnlineGifs([]);
          setHasMore(false);
          setOnlineExhausted(true);
        }
      } finally {
        if (!cancelled) setLoadingOnline(false);
      }
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, fetchOnlinePage]);

  // 3. Load more on scroll
  const loadMore = useCallback(async () => {
    if (!GIPHY_KEY || loadingOnline || loadingMore || !hasMore) return;

    setLoadingMore(true);
    try {
      const { items, moreAvailable } = await fetchOnlinePage(
        query,
        offsetRef.current
      );
      setOnlineGifs((prev) => {
        const seen = new Set(prev.map((g) => g.id));
        const unique = items.filter((g) => !seen.has(g.id));
        return [...prev, ...unique];
      });
      offsetRef.current += items.length;
      setHasMore(moreAvailable);
      if (!moreAvailable) setOnlineExhausted(true);
    } catch {
      setHasMore(false);
      setOnlineExhausted(true);
    } finally {
      setLoadingMore(false);
    }
  }, [query, loadingOnline, loadingMore, hasMore, fetchOnlinePage]);

  return {
    query,
    setQuery,
    localGifs,
    onlineGifs,
    loadingLocal,
    loadingOnline,
    loadingMore,
    hasMore,
    onlineExhausted,
    loadMore,
  };
}
