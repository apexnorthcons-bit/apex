import { useCallback, useEffect, useState } from "react";
import { X, ChevronLeft, ChevronRight } from "lucide-react";

// Count-aware photo layout for feed posts: fewer photos render larger,
// many render as a compact grid with a "+N" tile. Tap any to open a lightbox.

const Tile = ({ photo, onClick, className, badge }) => (
  <button
    type="button"
    onClick={onClick}
    className={`relative overflow-hidden rounded-md bg-muted ${className}`}
  >
    <img
      src={photo.url}
      alt={photo.name || "Photo"}
      loading="lazy"
      className="h-full w-full object-cover"
    />
    {badge != null && (
      <span className="absolute inset-0 flex items-center justify-center bg-black/55 text-xl font-semibold text-white">
        +{badge}
      </span>
    )}
  </button>
);

const Lightbox = ({ photos, index, onClose, onIndex }) => {
  const prev = useCallback(
    () => onIndex((index - 1 + photos.length) % photos.length),
    [index, photos.length, onIndex],
  );
  const next = useCallback(
    () => onIndex((index + 1) % photos.length),
    [index, photos.length, onIndex],
  );

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft") prev();
      if (e.key === "ArrowRight") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, prev, next]);

  const photo = photos[index];
  if (!photo) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4" onClick={onClose}>
      <button className="absolute right-4 top-4 text-white/70 hover:text-white" onClick={onClose}>
        <X size={22} />
      </button>
      {photos.length > 1 && (
        <button
          className="absolute left-3 text-white/60 hover:text-white"
          onClick={(e) => { e.stopPropagation(); prev(); }}
        >
          <ChevronLeft size={30} />
        </button>
      )}
      <img
        src={photo.url}
        alt={photo.name || "Photo"}
        className="max-h-[85vh] max-w-[90vw] rounded object-contain"
        onClick={(e) => e.stopPropagation()}
      />
      {photos.length > 1 && (
        <button
          className="absolute right-3 text-white/60 hover:text-white"
          onClick={(e) => { e.stopPropagation(); next(); }}
        >
          <ChevronRight size={30} />
        </button>
      )}
      <span className="absolute bottom-4 text-xs text-white/50">
        {index + 1} / {photos.length}
      </span>
    </div>
  );
};

const PostPhotos = ({ photos = [] }) => {
  const [open, setOpen] = useState(null);
  const n = photos.length;
  if (n === 0) return null;

  const show = (i) => () => setOpen(i);
  let grid;

  if (n === 1) {
    grid = (
      <button
        type="button"
        onClick={show(0)}
        className="block w-full overflow-hidden rounded-lg bg-muted"
      >
        <img
          src={photos[0].url}
          alt={photos[0].name || "Photo"}
          className="max-h-[460px] w-full object-cover"
        />
      </button>
    );
  } else if (n === 2) {
    grid = (
      <div className="grid grid-cols-2 gap-1.5">
        {photos.map((p, i) => (
          <Tile key={p.path || i} photo={p} onClick={show(i)} className="aspect-square" />
        ))}
      </div>
    );
  } else if (n === 3) {
    grid = (
      <div className="grid grid-cols-2 gap-1.5">
        <Tile photo={photos[0]} onClick={show(0)} className="row-span-2 h-full" />
        <Tile photo={photos[1]} onClick={show(1)} className="aspect-square" />
        <Tile photo={photos[2]} onClick={show(2)} className="aspect-square" />
      </div>
    );
  } else if (n === 4) {
    grid = (
      <div className="grid grid-cols-2 gap-1.5">
        {photos.map((p, i) => (
          <Tile key={p.path || i} photo={p} onClick={show(i)} className="aspect-square" />
        ))}
      </div>
    );
  } else {
    const shown = photos.slice(0, 6);
    const extra = n - shown.length;
    grid = (
      <div className="grid grid-cols-3 gap-1.5">
        {shown.map((p, i) => (
          <Tile
            key={p.path || i}
            photo={p}
            onClick={show(i)}
            className="aspect-square"
            badge={i === shown.length - 1 && extra > 0 ? extra : null}
          />
        ))}
      </div>
    );
  }

  return (
    <>
      {grid}
      {open !== null && (
        <Lightbox photos={photos} index={open} onClose={() => setOpen(null)} onIndex={setOpen} />
      )}
    </>
  );
};

export default PostPhotos;
