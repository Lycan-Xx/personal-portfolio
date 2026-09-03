import React, {
  useState,
  useEffect,
  useRef,
  useCallback,
  useMemo,
} from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useInView } from "react-intersection-observer";
import { Icons } from "../../utils/iconMap";
const FaGithub = (p) => <Icons.github {...p} />;
const FaExternalLinkAlt = (p) => <Icons.external {...p} />;
const FaClock = (p) => <Icons.clock {...p} />;
const FaCodeBranch = (p) => <Icons.branch {...p} />;
const FaTimes = (p) => <Icons.close {...p} />;
const FaChevronLeft = (p) => <Icons.prev {...p} />;
const FaChevronRight = (p) => <Icons.next {...p} />;
import { useProjects } from "../../hooks/useProjects";
import { formatLastUpdated } from "../../utils/dateHelpers";

// ─── CONSTANTS ────────────────────────────────────────────────────────────────
const CAROUSEL_INTERVAL = 4000;
const SLIDE_DURATION = 0.55;

// ─── HELPERS ─────────────────────────────────────────────────────────────────
const getImageUrl = (image, width = 800) => {
  if (!image) return null;
  if (typeof image === "string") {
    if (image.includes('/image/upload/') && !image.includes(`/w_${width}`)) {
      return image.replace('/image/upload/', `/image/upload/f_auto,q_auto,w_${width},c_limit/`);
    }
    return image;
  }
  return null;
};

const FALLBACK_IMG =
  "https://images.unsplash.com/photo-1461749280684-dccba630e2f6?w=800&h=600&fit=crop";

const ProjectDescription = ({ text }) => {
  const blocks = (text || '')
    .split(/\n\s*\n/)
    .map((block) => block.trim())
    .filter(Boolean);

  return (
    <div className="space-y-3 text-[11px] text-slate-300 leading-relaxed">
      {blocks.map((block, index) => {
        const lines = block.split('\n').map((line) => line.trim()).filter(Boolean);
        const heading = lines[0]?.match(/^#{1,6}\s+(.+)/);
        const list = lines.length > 0 && lines.every((line) => /^[-*]\s+/.test(line));

        if (heading) {
          return (
            <h3 key={index} className="text-xs text-cyan-400 font-semibold">
              {heading[1]}
            </h3>
          );
        }

        if (list) {
          return (
            <ul key={index} className="list-disc pl-4 space-y-1">
              {lines.map((line) => <li key={line}>{line.replace(/^[-*]\s+/, '')}</li>)}
            </ul>
          );
        }

        return <p key={index}>{block.replace(/^#\s+/gm, '').replace(/\*\*/g, '')}</p>;
      })}
    </div>
  );
};

// ─── STATUS CONFIG ────────────────────────────────────────────────────────────
const STATUS_CONFIG = {
  active: {
    dot: "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]",
    text: "text-emerald-400",
    badge: "text-emerald-400 bg-emerald-400/10 border-emerald-400/20",
    label: "active",
  },
  dormant: {
    dot: "bg-slate-500",
    text: "text-slate-400",
    badge: "text-slate-400 bg-slate-400/10 border-slate-400/20",
    label: "dormant",
  },
  experimental: {
    dot: "bg-violet-400 shadow-[0_0_8px_rgba(167,139,250,0.8)]",
    text: "text-violet-400",
    badge: "text-violet-400 bg-violet-400/10 border-violet-400/20",
    label: "experimental",
  },
  archived: {
    dot: "bg-rose-500",
    text: "text-rose-400",
    badge: "text-rose-400 bg-rose-400/10 border-rose-400/20",
    label: "archived",
  },
};

// ─── STATUS ROTATOR (like JobRotator) ────────────────────────────────────────────
const StatusRotator = ({ status }) => {
  const [index, setIndex] = useState(0);
  const [shouldRotate, setShouldRotate] = useState(false);
  const statuses = shouldRotate
    ? [status, status === 'active' ? 'shipping' : status, status === 'dormant' ? 'resting' : status]
    : [status];
  const displayStatus = statuses[index % statuses.length];
  const badgeClass = STATUS_CONFIG[displayStatus]?.badge || STATUS_CONFIG[status]?.badge || '';

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setShouldRotate(!media.matches);
    update();
    media.addEventListener?.('change', update);
    return () => media.removeEventListener?.('change', update);
  }, []);

  useEffect(() => {
    if (statuses.length <= 1) return;
    const interval = setInterval(() => {
      setIndex(i => (i + 1) % statuses.length);
    }, 2500);
    return () => clearInterval(interval);
  }, [statuses.length]);

  return (
    <div className="relative h-6 overflow-hidden inline-block">
      <AnimatePresence mode="wait">
        <motion.span
          key={index}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -16 }}
          transition={{ duration: 0.4, ease: [0.25, 0.46, 0.45, 0.94] }}
          className="absolute inset-0 flex items-center justify-center"
          style={{ fontFamily: "JetBrains Mono, monospace", fontSize: "10px", fontWeight: 600 }}
        >
          <span className={`px-2 py-0.5 rounded border ${badgeClass}`}>
            {displayStatus}
          </span>
        </motion.span>
      </AnimatePresence>
    </div>
  );
};

// ─── IMAGE CAROUSEL (drawer version — large) ─────────────────────────────────
const DrawerCarousel = React.memo(({ images, title, autoPlay = true, fit = "contain", heightClass, maxHeight = "50vh", minHeight = "240px", imageWidth = 1200 }) => {
  const [current, setCurrent] = useState(0);
  const [dir, setDir] = useState(1);
  const [tabHidden, setTabHidden] = useState(typeof document !== "undefined" && document.hidden);
  const [aspectRatio, setAspectRatio] = useState(16 / 9); // sensible default

  useEffect(() => {
    if (images.length < 2) return undefined;
    const nextUrl = getImageUrl(images[(current + 1) % images.length], imageWidth);
    if (!nextUrl) return undefined;

    const timer = window.setTimeout(() => {
      const image = new Image();
      image.decoding = 'async';
      image.src = nextUrl;
    }, 250);

    return () => window.clearTimeout(timer);
  }, [images, current, imageWidth]);

  // Measure the first image's natural aspect ratio to size the container
  useEffect(() => {
    const url = getImageUrl(images[0], imageWidth);
    if (!url) return;
    const img = new Image();
    img.onload = () => {
      if (img.naturalWidth && img.naturalHeight) {
        setAspectRatio(img.naturalWidth / img.naturalHeight);
      }
    };
    img.src = url;
  }, [images, imageWidth]);

  useEffect(() => {
    const onVis = () => setTabHidden(document.hidden);
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  useEffect(() => {
    if (!autoPlay || images.length <= 1 || tabHidden) return;
    const t = setInterval(() => {
      setDir(1);
      setCurrent((p) => (p + 1) % images.length);
    }, CAROUSEL_INTERVAL);
    return () => clearInterval(t);
  }, [images.length, autoPlay, tabHidden]);

  const goTo = useCallback((idx) => {
    setDir(idx > current ? 1 : -1);
    setCurrent(idx);
  }, [current]);

  const prev = () => {
    setDir(-1);
    setCurrent((p) => (p - 1 + images.length) % images.length);
  };
  const next = () => {
    setDir(1);
    setCurrent((p) => (p + 1) % images.length);
  };

  const currentUrl = getImageUrl(images[current], imageWidth) || FALLBACK_IMG;

  // If a fixed heightClass is provided, use the old fixed-height approach;
  // otherwise, let aspect-ratio drive the height.
  const containerStyle = heightClass
    ? {}
    : { aspectRatio, maxHeight, minHeight };

  return (
    <div
      className={`relative w-full ${heightClass || ""} rounded-xl overflow-hidden group bg-slate-900/40`}
      style={containerStyle}
    >
      <AnimatePresence mode="sync" initial={false} custom={dir}>
        <motion.div
          key={current}
          custom={dir}
          variants={{
            enter: (d) => ({ x: d > 0 ? "100%" : "-100%", opacity: 0 }),
            center: { x: "0%", opacity: 1 },
            exit: (d) => ({ x: d > 0 ? "-100%" : "100%", opacity: 0 }),
          }}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ duration: SLIDE_DURATION, ease: [0.25, 0.46, 0.45, 0.94] }}
          className="absolute inset-0"
        >
          <img
            src={currentUrl}
            alt={images[current]?.alt || title}
            loading="lazy"
            decoding="async"
            className={`w-full h-full ${fit === "cover" ? "object-cover" : "object-contain"}`}
            onError={(e) => { e.currentTarget.src = FALLBACK_IMG; }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
        </motion.div>
      </AnimatePresence>

      {/* Prev / Next arrows */}
      {images.length > 1 && (
        <>
          <button
            type="button"
            onClick={prev}
            aria-label={`Previous image for ${title}`}
            className="absolute left-2 top-1/2 -translate-y-1/2 z-10 w-7 h-7
                       rounded-full bg-black/50 flex items-center justify-center
                       opacity-0 group-hover:opacity-100 transition-opacity
                       hover:bg-black/70 text-white"
          >
            <FaChevronLeft size={10} />
          </button>
          <button
            type="button"
            onClick={next}
            aria-label={`Next image for ${title}`}
            className="absolute right-2 top-1/2 -translate-y-1/2 z-10 w-7 h-7
                       rounded-full bg-black/50 flex items-center justify-center
                       opacity-0 group-hover:opacity-100 transition-opacity
                       hover:bg-black/70 text-white"
          >
            <FaChevronRight size={10} />
          </button>

          {/* Dot strip */}
          <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 flex gap-1.5 z-10">
            {images.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => goTo(i)}
                aria-label={`Show image ${i + 1} of ${images.length}`}
                aria-current={i === current ? 'true' : undefined}
                className={`rounded-full transition-all duration-300 ${i === current
                  ? "w-4 h-1.5 bg-[var(--color-accent)]"
                  : "w-1.5 h-1.5 bg-white/30 hover:bg-white/50"
                  }`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
});
DrawerCarousel.displayName = "DrawerCarousel";

// ─── SMALL CARD THUMBNAIL ─────────────────────────────────────────────────────
const CardThumbnail = React.memo(({ images, isSliding, title }) => {
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    if (!isSliding || images.length <= 1) return;
    const t = setInterval(() => {
      setCurrent((p) => (p + 1) % images.length);
    }, CAROUSEL_INTERVAL + 800);
    return () => clearInterval(t);
  }, [isSliding, images.length]);

  const url = getImageUrl(images[current]) || FALLBACK_IMG;

  return (
    <div className="absolute inset-0 overflow-hidden rounded-t-xl">
      <AnimatePresence mode="sync" initial={false}>
        <motion.img
          key={current}
          src={url}
          alt={title}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.6 }}
          className="absolute inset-0 w-full h-full object-cover"
          onError={(e) => { e.currentTarget.src = FALLBACK_IMG; }}
        />
      </AnimatePresence>
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
    </div>
  );
});
CardThumbnail.displayName = "CardThumbnail";

// ─── PROJECT WALL CARD ────────────────────────────────────────────────────────
const ProjectCard = React.memo(({ project, index, isSelected, onClick, inView }) => {
  const [isHovered, setIsHovered] = useState(false);
  const status = STATUS_CONFIG[project.status] || STATUS_CONFIG.dormant;
  const images = project.images || [];
  const formattedDate = useMemo(
    () => formatLastUpdated(project.lastUpdated || project._updatedAt),
    [project.lastUpdated, project._updatedAt]
  );

  return (
    <motion.div
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      initial={{ opacity: 0, y: 24 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.4, delay: index * 0.06 }}
      onClick={onClick}
      className={`relative rounded-xl cursor-pointer overflow-hidden
                  border transition-all duration-300 group
                  ${isSelected
          ? "border-[var(--color-accent)]/60 shadow-[0_0_20px_rgba(66,188,188,0.15)]"
          : "border-[var(--color-accent)]/15 hover:border-[var(--color-accent)]/35"
        }`}
      style={{ background: "rgba(15,23,42,0.85)" }}
    >
      {/* Thumbnail area */}
      <div className="relative h-32 md:h-36 overflow-hidden rounded-t-xl bg-slate-900">
        {images.length > 0 ? (
          <CardThumbnail images={images} isSliding={isHovered || isSelected} title={project.title} />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-slate-800 to-slate-900" />
        )}

        {/* Featured badge */}
        {project.featured && (
          <div
            className="absolute top-2 left-2 z-10 text-[8px] px-2 py-0.5 rounded
                       text-[var(--color-secondary)] bg-[var(--color-secondary)]/10
                       border border-[var(--color-secondary)]/25"
            style={{ fontFamily: "JetBrains Mono, monospace" }}
          >
            featured
          </div>
        )}

        {/* Status dot */}
        <div className="absolute top-2 right-2 z-10 flex items-center gap-1.5">
          <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${status.dot}`} />
        </div>

        {/* Selected indicator — cyan left border glow */}
        {isSelected && (
          <div className="absolute left-0 top-0 bottom-0 w-0.5 bg-[var(--color-accent)] z-20" />
        )}
      </div>

      {/* Card body */}
      <div className="p-4" style={{ fontFamily: "JetBrains Mono, monospace" }}>
        <div className="flex items-start justify-between gap-4 mb-2.5">
          <h3
            className="text-white leading-tight line-clamp-1 flex-1 text-sm md:text-base font-semibold"
            style={{ fontFamily: "JetBrains Mono, monospace" }}
          >
            {project.title}
          </h3>
          <span className={`text-[10px] flex-shrink-0 px-2 py-0.5 rounded border ${status.badge}`}>
            <StatusRotator status={project.status} />
          </span>
        </div>

        <p className="text-[10px] text-slate-400 line-clamp-2 leading-relaxed mb-3">
          {project.description}
        </p>

        {/* Tags — first 2 only */}
        <div className="flex gap-1.5 flex-wrap">
          {(project.tags || []).slice(0, 2).map((tag) => (
            <span
              key={tag}
              className="text-[8px] px-1.5 py-0.5 rounded
                         text-[var(--color-accent)] bg-[var(--color-accent)]/10
                         border border-[var(--color-accent)]/20"
            >
              {tag}
            </span>
          ))}
          {(project.tags || []).length > 2 && (
            <span className="text-[8px] px-1.5 py-0.5 rounded text-slate-400 bg-slate-800 border border-slate-700/50">
              +{project.tags.length - 2}
            </span>
          )}
        </div>

        {/* Date */}
        <div className="flex items-center gap-1 mt-2.5 pt-2 border-t border-[var(--color-accent)]/8">
          <FaClock size={8} className="text-slate-500" />
          <span className="text-[8px] text-slate-500">{formattedDate}</span>
        </div>
      </div>
    </motion.div>
  );
});
ProjectCard.displayName = "ProjectCard";

// ─── DETAIL DRAWER ────────────────────────────────────────────────────────────
const DetailDrawer = ({ project, onClose, projects, onNavigate }) => {
  const status = STATUS_CONFIG[project?.status] || STATUS_CONFIG.dormant;
  const images = project?.images || [];
  const currentIdx = projects.findIndex((p) => (p._id || p.id) === (project?._id || project?.id));
  const formattedDate = useMemo(
    () => formatLastUpdated(project?.lastUpdated || project?._updatedAt),
    [project?.lastUpdated, project?._updatedAt]
  );

  return (
    <motion.div
      key={project?._id || project?.id}
      initial={{ opacity: 0, x: 40 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 40 }}
      transition={{ duration: 0.28, ease: "easeOut" }}
      className=""
      style={{ fontFamily: "JetBrains Mono, monospace" }}
    >
      {/* Drawer top bar */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <span className={`w-2 h-2 rounded-full flex-shrink-0 ${status.dot}`} />
          <span className="text-[9px] text-slate-400">
            {currentIdx + 1} / {projects.length}
          </span>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={() => currentIdx > 0 && onNavigate(projects[currentIdx - 1])}
            disabled={currentIdx === 0}
            className="w-8 h-8 rounded-lg flex items-center justify-center
                       text-slate-300 border border-slate-500/40
                       hover:text-[var(--color-accent)] hover:border-[var(--color-accent)]/40
                       hover:bg-[var(--color-accent)]/5 disabled:opacity-20 disabled:cursor-not-allowed
                       transition-all duration-150"
          >
            <FaChevronLeft size={11} />
          </button>
          <button
            onClick={() => currentIdx < projects.length - 1 && onNavigate(projects[currentIdx + 1])}
            disabled={currentIdx === projects.length - 1}
            className="w-8 h-8 rounded-lg flex items-center justify-center
                       text-slate-300 border border-slate-500/40
                       hover:text-[var(--color-accent)] hover:border-[var(--color-accent)]/40
                       hover:bg-[var(--color-accent)]/5 disabled:opacity-20 disabled:cursor-not-allowed
                       transition-all duration-150"
          >
            <FaChevronRight size={11} />
          </button>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center ml-1
                       text-slate-300 border border-slate-500/40
                       hover:text-rose-400 hover:border-rose-400/40
                       hover:bg-rose-400/5
                       transition-all duration-150"
          >
            <FaTimes size={11} />
          </button>
        </div>
      </div>

      {/* Carousel */}
      {images.length > 0 && (
        <div className="mb-4">
          <DrawerCarousel
            images={images}
            title={project.title}
            fit={project.imageFit === "cover" ? "cover" : "contain"}
          />
        </div>
      )}

      {/* Scrollable content */}
      <div className="pr-1 space-y-4">

        {/* Title block */}
        <div>
          {/* Commit-style hash line */}
          <div className="flex items-center gap-2 mb-3">
            <span className="text-[9px] text-slate-500">
              commit{" "}
              <span className="text-[var(--color-accent)]/40">
                {(project._id || project.id || "").toString().slice(0, 7) || "a1b2c3d"}
              </span>
            </span>
            <div className="flex-1 h-px bg-[var(--color-accent)]/8" />
          </div>

          {/* Status + type badges */}
          <div className="flex items-center gap-2 flex-wrap mb-2">
            <span className={`text-[9px] px-2 py-0.5 rounded border ${status.badge}`}>
              <StatusRotator status={status.label} />
            </span>
            {project.featured && (
              <span
                className="text-[9px] px-2 py-0.5 rounded border
                            text-[var(--color-secondary)] bg-[var(--color-secondary)]/8
                            border-[var(--color-secondary)]/25"
              >
                featured
              </span>
            )}
          </div>

          <h2
            className="text-white leading-tight mb-2"
            style={{ fontFamily: "ChocoCooky", fontSize: "clamp(36px, 4vw, 44px)", textShadow: "0 0 15px rgba(66, 188, 188, 0.1)" }}
          >
            {project.title}
          </h2>

          <div className="flex items-center gap-4 mt-2">
            <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
              <FaClock size={9} />
              <span>{formattedDate}</span>
            </div>
            <span className={`text-[10px] flex-shrink-0 px-2 py-0.5 rounded border ${status.badge}`}>
              {status.label}
            </span>
          </div>
        </div>

        {/* Divider */}
        <div className="h-px bg-[var(--color-accent)]/8" />

        {/* Description */}
        <div className="mb-4">
          <ProjectDescription text={project.description} />
        </div>

        {/* Full stack */}
        {(project.tags || []).length > 0 && (
          <div>
            <p className="text-[9px] text-slate-400 uppercase tracking-widest mb-2">
              stack
            </p>
            <div className="flex flex-wrap gap-1.5">
              {project.tags.map((tag) => (
                <span
                  key={tag}
                  className="text-[9px] px-2 py-0.5 rounded border
                             text-[var(--color-accent)] bg-[var(--color-accent)]/10
                             border-[var(--color-accent)]/25"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Links */}
        <div className="flex gap-2 pt-1">
          {(project.link || project.liveLink) && (
            <a
              href={project.link || project.liveLink}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg
                         text-[10px] font-medium no-underline transition-all duration-200
                         text-[var(--color-accent)] bg-[var(--color-accent)]/8
                         border border-[var(--color-accent)]/20
                         hover:bg-[var(--color-accent)]/15 hover:border-[var(--color-accent)]/40"
            >
              <FaExternalLinkAlt size={10} />
              Live Demo
            </a>
          )}
          {(project.repo || project.repoLink) && (
            <a
              href={project.repo || project.repoLink}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg
                         text-[10px] font-medium no-underline transition-all duration-200
                         text-slate-400 bg-slate-800/50
                         border border-slate-700/40
                         hover:bg-slate-700/50 hover:text-white hover:border-slate-600"
            >
              <FaGithub size={10} />
              Source Code
            </a>
          )}
        </div>
      </div>
    </motion.div>
  );
};

// ─── MOBILE CARD (story-card; used inside horizontal snap carousel) ──────────
const MobileProjectCard = ({ project, index, inView, onOpenDetail }) => {
  const status = STATUS_CONFIG[project.status] || STATUS_CONFIG.dormant;
  const images = project.images || [];

  const { short, isTruncated } = useMemo(() => {
    const text = (project.description || "")
      .replace(/^#{1,6}\s+/gm, '')
      .replace(/\*\*/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    const words = text.trim().split(/\s+/);
    if (words.length <= 40) return { short: text, isTruncated: false };
    return { short: words.slice(0, 40).join(" ") + "…", isTruncated: true };
  }, [project.description]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.4, delay: Math.min(index, 3) * 0.05 }}
      className="snap-center shrink-0 w-full px-2"
      style={{ fontFamily: "JetBrains Mono, monospace" }}
    >
      <div
        className="rounded-xl border border-[var(--color-accent)]/15 overflow-hidden"
        style={{ background: "rgba(15,23,42,0.85)" }}
      >
        {/* Header — title row above the image (never clipped) */}
        <div className="flex items-center justify-between gap-3 px-4 pt-4 pb-2.5">
          <h3 className="text-white text-[15px] font-semibold leading-tight line-clamp-1 flex-1 min-w-0">
            {project.title}
          </h3>
          <span className={`text-[10px] flex-shrink-0 px-2 py-0.5 rounded border ${status.badge}`}>
            <StatusRotator status={project.status} />
          </span>
        </div>

        {/* Image */}
        {images.length > 0 && (
          <div className="relative h-44 bg-slate-900/40">
            <DrawerCarousel
              images={images}
              title={project.title}
              autoPlay={false}
              fit={project.imageFit === "contain" ? "contain" : "cover"}
              heightClass="h-44"
              imageWidth={640}
            />
          </div>
        )}

        <div className="p-4">
          <p className="text-[12px] text-slate-300 leading-relaxed mb-3">
            {short}
            {isTruncated && (
              <>
                {" "}
                <button
                  type="button"
                  onClick={() => onOpenDetail?.(project)}
                  className="text-[var(--color-accent)] hover:underline font-medium"
                >
                  read more →
                </button>
              </>
            )}
          </p>

          {/* Tags */}
          <div className="flex flex-wrap gap-1.5 mb-3">
            {(project.tags || []).slice(0, 4).map((tag) => (
              <span
                key={tag}
                className="text-[10px] px-2 py-0.5 rounded
                           text-[var(--color-accent)] bg-[var(--color-accent)]/10
                           border border-[var(--color-accent)]/20"
              >
                {tag}
              </span>
            ))}
          </div>

          {/* Links */}
          <div className="flex gap-2">
            {(project.link || project.liveLink) && (
              <a
                href={project.link || project.liveLink}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg
                           text-[11px] no-underline
                           text-[var(--color-accent)] bg-[var(--color-accent)]/8
                           border border-[var(--color-accent)]/20"
              >
                <FaExternalLinkAlt size={10} /> Live
              </a>
            )}
            {(project.repo || project.repoLink) && (
              <a
                href={project.repo || project.repoLink}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg
                           text-[11px] no-underline
                           text-slate-300 bg-slate-800/50 border border-slate-700/40"
              >
                <FaGithub size={10} /> Source
              </a>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
};

// ─── MAIN WORKS COMPONENT ────────────────────────────────────────────────────
export const Works = () => {
  const [sectionRef, sectionInView] = useInView({ triggerOnce: true, threshold: 0.05 });
  const [gridRef, gridInView] = useInView({ triggerOnce: true, threshold: 0.05 });
  const [mobileRef, mobileInView] = useInView({ triggerOnce: true, threshold: 0.05 });
  const { projects, loading, error } = useProjects();
  const [selected, setSelected] = useState(null);
  const [mobileSelected, setMobileSelected] = useState(null);
  const listScrollRef = useRef(null);
  const listItemRefs = useRef([]);
  const mobileScrollRef = useRef(null);
  const mobileItemRefs = useRef([]);
  const [mobileIndex, setMobileIndex] = useState(0);
  const isInitialMount = useRef(true);

  // Auto-select first project on desktop
  useEffect(() => {
    if (projects?.length && !selected) {
      setSelected(projects[0]);
    }
  }, [projects]);

  // Auto-scroll left list to selected on desktop (but skip on initial mount)
  useEffect(() => {
    if (!selected || !projects?.length) return;
    // Skip scrolling on initial mount to prevent unwanted page scroll
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }
    const idx = projects.findIndex((p) => (p._id || p.id) === (selected._id || selected.id));
    const el = listItemRefs.current[idx];
    if (el) el.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [selected, projects]);

  // Keyboard nav: ↑/↓ to switch project, Esc to clear
  useEffect(() => {
    const handler = (e) => {
      if (!projects?.length) return;
      if (e.key === "Escape") {
        setSelected(null);
        return;
      }
      if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
      const tag = (e.target?.tagName || "").toLowerCase();
      if (tag === "input" || tag === "textarea") return;
      const idx = selected
        ? projects.findIndex((p) => (p._id || p.id) === (selected._id || selected.id))
        : -1;
      const next = e.key === "ArrowDown"
        ? Math.min(projects.length - 1, idx + 1)
        : Math.max(0, idx - 1);
      if (next !== idx) {
        e.preventDefault();
        setSelected(projects[next]);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [selected, projects]);

  // Mobile carousel: track active index based on scroll position
  useEffect(() => {
    const el = mobileScrollRef.current;
    if (!el || !projects?.length) return;
    const onScroll = () => {
      const i = Math.round(el.scrollLeft / el.clientWidth);
      setMobileIndex(Math.max(0, Math.min(projects.length - 1, i)));
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, [projects]);

  useEffect(() => {
    if (!mobileSelected) return undefined;

    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setMobileSelected(null);
    };

    document.addEventListener('keydown', closeOnEscape);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', closeOnEscape);
      document.body.style.overflow = previousOverflow;
    };
  }, [mobileSelected]);

  const scrollMobileTo = (i) => {
    const el = mobileScrollRef.current;
    if (!el) return;
    el.scrollTo({ left: i * el.clientWidth, behavior: "smooth" });
  };

  // ── Loading / error / empty ──────────────────────────────────────────────
  if (loading) {
    return (
      <section className="relative min-h-screen py-32 z-20 flex items-center justify-center">
        <div className="text-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] }}
          >
            <div className="w-20 h-20 mx-auto mb-6 border-4 border-[var(--color-accent)] border-t-transparent rounded-full animate-spin" />
          </motion.div>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="text-cyan-400/80 text-[11px]"
            style={{ fontFamily: "JetBrains Mono, monospace" }}
          >
            loading projects…
          </motion.p>
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="relative min-h-screen py-32 z-20 flex items-center justify-center">
        <div
          className="text-center"
          style={{ fontFamily: "JetBrains Mono, monospace" }}
        >
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="text-rose-400 text-[11px] mb-2"
          >
            error loading projects
          </motion.p>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="text-slate-600 text-[10px] mb-4 max-w-md"
          >
            {error.message}
          </motion.p>
          <motion.button
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            onClick={() => window.location.reload()}
            className="text-[10px] px-4 py-2 rounded-lg
                      text-[var(--color-accent)] bg-[var(--color-accent)]/8
                      border border-[var(--color-accent)]/20
                      hover:bg-[var(--color-accent)]/15 transition-colors"
          >
            retry
          </motion.button>
        </div>
      </section>
    );
  }

  if (!projects?.length) {
    return (
      <section className="relative min-h-screen py-32 z-20 flex items-center justify-center">
        <div
          className="text-center"
          style={{ fontFamily: "JetBrains Mono, monospace" }}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] }}
          >
            <FaCodeBranch className="text-cyan-400/60 text-4xl mx-auto mb-4" />
          </motion.div>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5 }}
            className="text-slate-600 text-[11px]"
          >
            no projects found
          </motion.p>
        </div>
      </section>
    );
  }

  return (
    <section
      ref={sectionRef}
      id="works"
      className="relative py-16 sm:py-20 px-0 md:px-4 z-20"
    >
      {/* Animated background glow */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-cyan-400/5 animate-pulse" />
      </div>
      <div className="w-full max-w-[86rem] mx-auto relative">

        {/* Glass backdrop */}
        <div className="absolute inset-0 bg-black/60 backdrop-blur-sm rounded-none md:rounded-3xl" />

        <div className="relative p-6 md:p-10 z-10">

          {/* ── Header ── */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={sectionInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6, ease: [0.25, 0.46, 0.45, 0.94] }}
            className="mb-12"
          >
            <h2
              className="text-white relative inline-block pb-3
                          after:content-[''] after:absolute after:bottom-0 after:left-0
                          after:w-2/3 after:h-[3px] after:bg-[var(--color-accent)]"
              style={{ fontFamily: "ChocoCooky", fontSize: "clamp(32px, 4.5vw, 44px)", textShadow: "0 0 20px rgba(66, 188, 188, 0.15)" }}
            >
              {"< Works />"}
            </h2>
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.45, delay: 0.08 }}
              className="mt-2 text-slate-400 text-[11px]"
              style={{ fontFamily: "JetBrains Mono, monospace" }}
            >
              click a row to preview — <span className="text-slate-300">← →</span> or <span className="text-slate-300">Enter</span> to open
            </motion.p>
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="mt-4 text-cyan-400/80 text-[11px]"
              style={{ fontFamily: "JetBrains Mono, monospace" }}
            >
              {`// ${projects.filter((p) => p.status === "active").length} active · ${projects.length} total`}
            </motion.p>
          </motion.div>

          {/* ── DESKTOP: Snap-Lock Split View ── */}
          <div
            className="hidden md:flex gap-4 rounded-3xl overflow-hidden
                       border border-[var(--color-accent)]/15"
            style={{ height: "calc(100vh - 12rem)", minHeight: "700px", maxHeight: "900px" }}
          >
            {/* LEFT: Scrollable, snap-aligned compact list */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={sectionInView ? { opacity: 1, x: 0 } : {}}
              transition={{ duration: 0.5, delay: 0.1 }}
              ref={(el) => { gridRef(el); listScrollRef.current = el; }}
              className="w-[42%] h-full overflow-y-auto bg-black/40
                         border-r border-[var(--color-accent)]/12
                         scrollbar-thin scrollbar-thumb-[var(--color-accent)]/20
                         scrollbar-track-transparent"
              style={{ scrollSnapType: "y mandatory", scrollPaddingTop: "3rem" }}
            >
              {/* Wall header */}
              <div
                className="sticky top-0 z-10 px-5 py-3 border-b border-[var(--color-accent)]/10
                           bg-black/70 backdrop-blur-sm flex items-center justify-between"
                style={{ fontFamily: "JetBrains Mono, monospace" }}
              >
                <p className="text-[10px] text-slate-500 tracking-widest uppercase">
                  repository
                </p>
                <div className="flex items-center gap-3">
                  {Object.entries(STATUS_CONFIG).map(([key, cfg]) => {
                    const count = projects.filter((p) => p.status === key).length;
                    if (!count) return null;
                    return (
                      <div key={key} className="flex items-center gap-1">
                        <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
                        <span className={`text-[8px] ${cfg.text}`}>{count}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Compact horizontal-row list */}
              <div className="p-3 space-y-2" style={{ fontFamily: "JetBrains Mono, monospace" }}>
                {projects.map((project, i) => {
                  const isSel =
                    selected &&
                    (selected._id || selected.id) === (project._id || project.id);
                  const status = STATUS_CONFIG[project.status] || STATUS_CONFIG.dormant;
                    const thumb = getImageUrl((project.images || [])[0], 320) || FALLBACK_IMG;
                  return (
                    <motion.button
                      key={project._id || project.id}
                      ref={(el) => { listItemRefs.current[i] = el; }}
                      onClick={() => setSelected(project)}
                      initial={{ opacity: 0, y: 12 }}
                      animate={gridInView ? { opacity: 1, y: 0 } : {}}
                      transition={{ duration: 0.3, delay: Math.min(i, 8) * 0.04 }}
                      style={{
                        scrollSnapAlign: "start",
                        scrollSnapStop: "always",
                        background: isSel ? "rgba(66,188,188,0.08)" : "rgba(15,23,42,0.65)",
                      }}
                      className={`w-full text-left flex gap-3 p-2.5 rounded-lg
                                  border transition-all duration-200
                                  ${isSel
                          ? "border-[var(--color-accent)]/50 border-l-2 border-l-[var(--color-accent)]"
                          : "border-[var(--color-accent)]/10 hover:border-[var(--color-accent)]/30 hover:bg-[var(--color-accent)]/4"
                        }`}
                    >
                      {/* Thumb */}
                      <div className="relative w-20 h-20 flex-shrink-0 rounded-md overflow-hidden bg-slate-900">
                        <img
                          src={thumb}
                          alt={project.title}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover"
                          onError={(e) => { e.currentTarget.src = FALLBACK_IMG; }}
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
                      </div>

                      {/* Body */}
                      <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5">
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${status.dot}`} />
                            <h3 className="text-white text-[13px] font-semibold leading-tight truncate flex-1">
                              {project.title}
                            </h3>
                          </div>
                          <p className="text-[10px] text-slate-400 line-clamp-2 leading-relaxed">
                            {project.description}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 mt-1.5">
                          <span className={`text-[9px] px-1.5 py-0.5 rounded border ${status.badge}`}>
                            {status.label}
                          </span>
                          {project.featured && (
                            <span
                              className="text-[9px] px-1.5 py-0.5 rounded border
                                         text-[var(--color-secondary)] bg-[var(--color-secondary)]/10
                                         border-[var(--color-secondary)]/25"
                            >
                              ★
                            </span>
                          )}
                        </div>
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </motion.div>

            {/* RIGHT: Sticky / locked detail pane */}
            <div className="w-[58%] h-full overflow-y-auto bg-black/25 p-5
                          scrollbar-thin scrollbar-thumb-[var(--color-accent)]/20
                          scrollbar-track-transparent">
              <AnimatePresence mode="wait">
                {selected ? (
                  <DetailDrawer
                    key={selected._id || selected.id}
                    project={selected}
                    onClose={() => setSelected(null)}
                    projects={projects}
                    onNavigate={(p) => setSelected(p)}
                  />
                ) : (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="flex items-center justify-center h-full"
                  >
                    <div className="text-center text-slate-400" style={{ fontFamily: "JetBrains Mono, monospace" }}>
                      <div className="w-40 h-28 mx-auto mb-4 rounded-xl bg-gradient-to-br from-slate-800 to-slate-900 flex items-center justify-center">
                        <div className="animate-pulse text-slate-500">Select an item to preview</div>
                      </div>
                      <div className="text-[11px]">Tip: hover a row to see live thumbnail previews</div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* ── MOBILE: Horizontal swipeable story carousel ── */}
          <div ref={mobileRef} className="md:hidden">
            <div
              ref={mobileScrollRef}
              className="flex overflow-x-auto snap-x snap-mandatory no-scrollbar -mx-2"
              style={{ touchAction: "pan-x pan-y" }}
            >
              {projects.map((project, i) => (
                <div
                  key={project._id || project.id}
                  ref={(el) => (mobileItemRefs.current[i] = el)}
                  className="snap-center shrink-0 w-full"
                >
                  <MobileProjectCard
                    project={project}
                    index={i}
                    inView={mobileInView}
                    onOpenDetail={(p) => setMobileSelected(p)}
                  />
                </div>
              ))}
            </div>

            {/* Dot pager + counter */}
            <div className="flex items-center justify-between mt-4 px-2"
              style={{ fontFamily: "JetBrains Mono, monospace" }}>
              <div className="flex gap-1.5 flex-wrap">
                {projects.map((_, i) => (
                  <button
                    key={i}
                    onClick={() => scrollMobileTo(i)}
                    aria-label={`Go to project ${i + 1}`}
                    className={`rounded-full transition-all duration-300 ${i === mobileIndex
                      ? "w-5 h-1.5 bg-[var(--color-accent)]"
                      : "w-1.5 h-1.5 bg-white/30 hover:bg-white/50"
                      }`}
                  />
                ))}
              </div>
              <span className="text-[10px] text-slate-400">
                {mobileIndex + 1} / {projects.length}
              </span>
            </div>
          </div>

          {/* Mobile Detail Overlay */}
          <AnimatePresence>
            {mobileSelected && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="fixed inset-0 z-[100] md:hidden bg-black/85 backdrop-blur-sm overflow-y-auto"
                onClick={() => setMobileSelected(null)}
                role="dialog"
                aria-modal="true"
                aria-label={`${mobileSelected.title} project details`}
              >
                <motion.div
                  initial={{ y: 30, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: 30, opacity: 0 }}
                  transition={{ duration: 0.25 }}
                  className="min-h-screen p-4 pt-6"
                  onClick={(e) => e.stopPropagation()}
                >
                  <DetailDrawer
                    key={mobileSelected._id || mobileSelected.id}
                    project={mobileSelected}
                    onClose={() => setMobileSelected(null)}
                    projects={projects}
                    onNavigate={(p) => setMobileSelected(p)}
                  />
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Footer count — desktop only */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={sectionInView ? { opacity: 1 } : {}}
            transition={{ delay: 0.9 }}
            className="hidden md:flex mt-10 items-center gap-2"
            style={{ fontFamily: "JetBrains Mono, monospace" }}
          >
            <span className="w-2 h-2 rounded-full bg-[var(--color-accent)] animate-pulse" />
            <span className="text-[9px] text-slate-500">
              {projects.length} projects · click any row to inspect · ↑/↓ to navigate
            </span>
          </motion.div>

        </div>
      </div>
    </section>
  );
};

export default Works;
