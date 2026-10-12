import { Check } from "lucide-react";

// Grid of the project's photos; click to select. Selection order = display
// order on the website, and the first pick is the cover.
const ShowcasePhotoPicker = ({ photos, selected, onToggle }) => {
  if (photos.length === 0) {
    return (
      <p className="text-sm text-muted-foreground rounded-md border border-dashed p-4 text-center">
        No photos on this project yet. Upload some in the Photos tab or on a task first.
      </p>
    );
  }

  return (
    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-64 overflow-y-auto pr-1">
      {photos.map((photo) => {
        const order = selected.indexOf(photo.url);
        const isSelected = order !== -1;
        return (
          <button
            key={photo.url}
            type="button"
            onClick={() => onToggle(photo.url)}
            aria-pressed={isSelected}
            className={`relative aspect-square overflow-hidden rounded-md border-2 transition-colors ${
              isSelected ? "border-primary" : "border-transparent hover:border-muted-foreground/40"
            }`}
          >
            <img
              src={photo.webUrl || photo.url}
              alt={photo.name || ""}
              loading="lazy"
              className="h-full w-full object-cover"
            />
            {isSelected && (
              <span className="absolute top-1 left-1 flex h-6 min-w-6 items-center justify-center rounded-full bg-primary px-1.5 text-xs font-semibold text-primary-foreground">
                {order === 0 ? <Check size={13} /> : order + 1}
              </span>
            )}
            {order === 0 && (
              <span className="absolute bottom-0 inset-x-0 bg-primary text-primary-foreground text-[10px] font-semibold py-0.5">
                Cover
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
};

export default ShowcasePhotoPicker;
