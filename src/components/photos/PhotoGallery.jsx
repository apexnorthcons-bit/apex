import { useState } from "react";
import { deletePhoto } from "../../firebase/storage";
import { Trash2, X, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "../ui/button";

const PhotoGallery = ({ photos = [], onDelete, showDelete = true }) => {
  const [lightbox, setLightbox] = useState(null); // index of open photo

  const handleDelete = async (photo, index) => {
    try {
      await deletePhoto(photo.path);
      if (photo.webPath) deletePhoto(photo.webPath).catch(() => {});
      onDelete(index);
    } catch (err) {
      console.error("Delete photo failed:", err);
    }
  };

  const handlePrev = () => {
    setLightbox((prev) => (prev > 0 ? prev - 1 : photos.length - 1));
  };

  const handleNext = () => {
    setLightbox((prev) => (prev < photos.length - 1 ? prev + 1 : 0));
  };

  if (photos.length === 0) {
    return <p className="text-xs text-muted-foreground">No photos yet</p>;
  }

  return (
    <>
      {/* Grid */}
      <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
        {photos.map((photo, index) => (
          <div
            key={photo.path || index}
            className="relative group aspect-square rounded-md overflow-hidden bg-muted cursor-pointer"
            onClick={() => setLightbox(index)}
          >
            <img
              src={photo.url}
              alt={photo.name || "Photo"}
              className="w-full h-full object-cover"
            />
            {showDelete && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleDelete(photo, index);
                }}
                className="absolute top-1 right-1 bg-black/60 text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <Trash2 size={10} />
              </button>
            )}
          </div>
        ))}
      </div>

      {/* Lightbox */}
      {lightbox !== null && (
        <div
          className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center"
          onClick={() => setLightbox(null)}
        >
          {/* Close */}
          <button
            className="absolute top-4 right-4 text-white hover:text-gray-300"
            onClick={() => setLightbox(null)}
          >
            <X size={24} />
          </button>

          {/* Prev */}
          {photos.length > 1 && (
            <button
              className="absolute left-4 text-white hover:text-gray-300"
              onClick={(e) => {
                e.stopPropagation();
                handlePrev();
              }}
            >
              <ChevronLeft size={32} />
            </button>
          )}

          {/* Image */}
          <img
            src={photos[lightbox]?.url}
            alt={photos[lightbox]?.name || "Photo"}
            className="max-h-[90vh] max-w-[90vw] object-contain rounded-md"
            onClick={(e) => e.stopPropagation()}
          />

          {/* Next */}
          {photos.length > 1 && (
            <button
              className="absolute right-4 text-white hover:text-gray-300"
              onClick={(e) => {
                e.stopPropagation();
                handleNext();
              }}
            >
              <ChevronRight size={32} />
            </button>
          )}

          {/* Counter */}
          <div className="absolute bottom-4 text-white text-sm">
            {lightbox + 1} / {photos.length}
          </div>
        </div>
      )}
    </>
  );
};

export default PhotoGallery;
