import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useInView } from 'react-intersection-observer';
import {
  fetchWithTimeout,
  retryAsync,
  readContentCache,
  writeContentCache,
} from '../../utils/contentCache';

// ─── CONFIG ───────────────────────────────────────────────────────────────────
const getMediumHandle = () => import.meta.env.VITE_MEDIUM_HANDLE || '@Lycan_Xx';
const getDevtoHandle = () => import.meta.env.VITE_DEVTO_HANDLE || 'lycan_xx';
const MAX_POSTS = 6;

const API_TIMEOUT = 10000;

// ─── FETCH HELPERS ────────────────────────────────────────────────────────────
// Helper to extract first image from HTML content
const extractThumbnailFromHtml = (htmlContent) => {
  if (!htmlContent) return null;
  const imgMatch = htmlContent.match(/<img[^>]+src=["']([^"']+)["']/i);
  return imgMatch ? imgMatch[1] : null;
};

const normaliseMedium = (item) => {
  // Try: thumbnail field, then enclosure, then extract from HTML
  const thumbnail = item.thumbnail || item.enclosure?.link || extractThumbnailFromHtml(item.content || item.description);
  return {
    id:          item.guid,
    title:       item.title,
    url:         item.link,
    pubDate:     item.pubDate,
    thumbnail:   thumbnail,
    readingTime: estimateReadTime(item.content || item.description || ''),
    source:      'Medium',
    sourceColor: '#00b382',
    sourceIcon:  'M',
    tags:        item.categories?.slice(0, 3) || [],
  };
};

const normaliseDevto = (item) => ({
  id:          item.guid,
  title:       item.title,
  url:         item.link,
  pubDate:     item.pubDate,
  thumbnail:   item.thumbnail || null,
  readingTime: estimateReadTime(item.content || item.description || ''),
  source:      'Dev.to',
  sourceColor: '#7c3aed',
  sourceIcon:  'D',
  tags:        item.categories?.slice(0, 3) || [],
});

const estimateReadTime = (html) => {
  const text  = html.replace(/<[^>]+>/g, '');
  const words = text.trim().split(/\s+/).length;
  return Math.max(1, Math.ceil(words / 200));
};

const formatDate = (dateStr) => {
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
};

// ─── CACHE ────────────────────────────────────────────────────────────────────
const CACHE_KEY = 'blog-feed-cache';
const CACHE_TTL = 1000 * 60 * 60 * 6; // 6 hours

/* Cache helpers live in src/utils/contentCache.js. */
// ─── SUB-COMPONENTS ───────────────────────────────────────────────────────────
const SourceBadge = ({ source, color, icon }) => (
  <span
    className="inline-flex items-center gap-1 text-xs font-mono px-2 py-0.5 rounded-full border border-secondary"
    style={{ color }}
  >
    <span className="font-bold">{icon}</span>
    {source}
  </span>
);

const SkeletonCard = ({ delay }) => (
  <motion.div
    className="glass-card p-5 animate-pulse"
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    transition={{ delay }}
  >
    <div className="h-3 bg-gray-700 rounded w-1/3 mb-4" />
    <div className="h-5 bg-gray-700 rounded w-3/4 mb-2" />
    <div className="h-4 bg-gray-800 rounded w-1/2 mb-4" />
    <div className="flex gap-2">
      <div className="h-5 bg-gray-700 rounded-full w-16" />
      <div className="h-5 bg-gray-700 rounded-full w-12" />
    </div>
  </motion.div>
);

const PostCard = ({ post, index }) => {
  const [hovered, setHovered] = useState(false);

  return (
    <motion.a
      href={post.url}
      target="_blank"
      rel="noopener noreferrer"
      className="block glass-card p-5 group relative overflow-hidden border border-secondary hover:border-secondary transition-colors duration-300 no-underline"
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: index * 0.08 }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* accent line */}
      <motion.div
        className="absolute inset-x-0 top-0 h-[2px]"
        style={{ background: post.sourceColor }}
        initial={{ scaleX: 0 }}
        animate={{ scaleX: hovered ? 1 : 0 }}
        transition={{ duration: 0.3 }}
      />

      {/* thumbnail */}
      {post.thumbnail && (
        <div className="mb-4 overflow-hidden rounded-md aspect-video bg-gray-800">
          <motion.img
            src={post.thumbnail}
            alt={post.title}
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover aspect-video opacity-70 group-hover:opacity-90 transition-opacity duration-300"
            animate={{ scale: hovered ? 1.04 : 1 }}
            transition={{ duration: 0.4 }}
            onError={(e) => { e.currentTarget.parentElement.style.display = 'none'; }}
          />
        </div>
      )}

      {/* header row */}
      <div className="flex items-center justify-between mb-3">
        <SourceBadge source={post.source} color={post.sourceColor} icon={post.sourceIcon} />
        <span className="text-xs text-gray-500 font-mono">{formatDate(post.pubDate)}</span>
      </div>

      {/* title */}
      <h3 className="text-sm font-semibold text-gray-200 group-hover:text-cyan-400 transition-colors duration-200 leading-snug mb-3 line-clamp-2">
        {post.title}
      </h3>

      {/* footer */}
      <div className="flex items-center justify-between mt-auto">
        <div className="flex flex-wrap gap-1">
          {post.tags.map((tag) => (
            <span key={tag} className="text-[10px] font-mono text-cyan-400/70 bg-slate-800/60 px-2 py-0.5 rounded">
              #{tag}
            </span>
          ))}
        </div>
        <span className="text-xs text-gray-500 font-mono whitespace-nowrap ml-2">
          {post.readingTime} min read
        </span>
      </div>

      {/* arrow */}
      <motion.span
        className="absolute bottom-4 right-4 text-cyan-400 text-sm font-mono opacity-0 group-hover:opacity-100 transition-opacity duration-200"
        animate={{ x: hovered ? 0 : -4 }}
        transition={{ duration: 0.2 }}
      >
        ↗
      </motion.span>
    </motion.a>
  );
};

// ─── MAIN COMPONENT ───────────────────────────────────────────────────────────
const BlogFeed = ({ onLoadStatus }) => {
  const [posts,   setPosts]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [retryAttempt, setRetryAttempt] = useState(0);
  const [filter,  setFilter]  = useState('All'); // 'All' | 'Medium' | 'Dev.to'

  const [ref, inView] = useInView({ triggerOnce: true, threshold: 0.05 });

  const load = async () => {
    onLoadStatus?.('loading');
    const cached = readContentCache(CACHE_KEY);
    if (Array.isArray(cached?.data) && posts.length === 0) {
      setPosts(cached.data);
      setLoading(false);
    }

    if (!cached?.data && posts.length === 0) setLoading(true);
    setRefreshing(true);
    setRetryAttempt(1);
    setError(null);

    try {
      const merged = await retryAsync(async () => {
        const res = await fetchWithTimeout('/api/blog/feed', {}, API_TIMEOUT);
        if (!res.ok) throw new Error(`Blog service unavailable (${res.status})`);
        const json = await res.json();
        const medium = Array.isArray(json.feeds?.medium) ? json.feeds.medium.map(normaliseMedium) : [];
        const devto = Array.isArray(json.feeds?.devto) ? json.feeds.devto.map(normaliseDevto) : [];

        const posts = [...medium, ...devto]
          .sort((a, b) => new Date(b.pubDate) - new Date(a.pubDate))
          .slice(0, MAX_POSTS);

        if (posts.length === 0) throw new Error('No posts found from either platform.');
        return posts;
      }, {
        attempts: 5,
        onRetry: (attempt) => setRetryAttempt(attempt),
      });

      setPosts(merged);
      writeContentCache(CACHE_KEY, merged, CACHE_TTL);
      onLoadStatus?.('success');
    } catch (err) {
      if (!cached?.data) {
        setError(err.name === 'AbortError' ? 'The writing feed took too long to respond.' : err.message);
      }
      onLoadStatus?.(cached?.data ? 'success' : 'error');
    } finally {
      setLoading(false);
      setRefreshing(false);
      setRetryAttempt(0);
    }
  };

  useEffect(() => { load(); }, []);

  const sources  = ['All', ...new Set(posts.map(p => p.source))];
  const filtered = filter === 'All' ? posts : posts.filter(p => p.source === filter);

  return (
    <section ref={ref} className="max-w-5xl mx-auto mt-4 px-4" id="blog">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={inView ? { opacity: 1, y: 0 } : {}}
        transition={{ duration: 0.5 }}
      >
        <div className="mb-6 text-center">
          <p className="text-gray-500 text-sm font-mono">
            thoughts from Medium &amp; Dev.to
          </p>
          {refreshing && <p className="text-gray-600 text-[10px] font-mono mt-1" aria-live="polite">updating{retryAttempt > 1 ? ` · retry ${retryAttempt}/5` : ''}…</p>}
        </div>

        {/* source filter tabs */}
        {!loading && !error && sources.length > 1 && (
          <div className="flex gap-2 justify-center mb-6">
            {sources.map(src => (
              <button
                key={src}
                onClick={() => setFilter(src)}
                className={`text-xs font-mono px-3 py-1 rounded border transition-colors duration-200 ${
                  filter === src
                    ? 'border-secondary text-cyan-400 bg-cyan-500/10'
                    : 'border-secondary text-gray-500 hover:border-secondary'
                }`}
              >
                {src}
              </button>
            ))}
          </div>
        )}

        {/* loading skeletons */}
        {loading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[...Array(3)].map((_, i) => <SkeletonCard key={i} delay={i * 0.08} />)}
          </div>
        )}

        {/* error */}
        {!loading && error && (
          <div className="glass-card p-8 text-center">
            <p className="text-red-400 font-mono text-sm mb-4">{error}</p>
            <button
              onClick={load}
              className="text-xs font-mono px-4 py-2 border border-secondary text-cyan-400 rounded hover:bg-cyan-500/10 transition-colors"
            >
              retry
            </button>
          </div>
        )}

        {/* posts grid */}
        {!loading && !error && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-5">
            {filtered.map((post, i) => <PostCard key={post.id} post={post} index={i} />)}
          </div>
        )}

        {/* view all */}
        {!loading && !error && (
          <div className="flex gap-4 justify-center mt-8">
            {getMediumHandle() !== '@your-medium-handle' && (
              <a
                href={`https://medium.com/${getMediumHandle()}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-mono text-gray-500 hover:text-cyan-400 border border-secondary hover:border-secondary px-4 py-2 rounded transition-colors duration-200"
              >
                All Medium posts ↗
              </a>
            )}
            {getDevtoHandle() !== 'your-devto-handle' && (
              <a
                href={`https://dev.to/${getDevtoHandle()}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-mono text-gray-500 hover:text-cyan-400 border border-secondary hover:border-secondary px-4 py-2 rounded transition-colors duration-200"
              >
                All Dev.to posts ↗
              </a>
            )}
          </div>
        )}
      </motion.div>
    </section>
  );
};

export default BlogFeed;
