import { useState, useRef } from "react";
import { useAuth } from "../../context/AuthContext";
import { uploadPhoto } from "../../firebase/storage";
import { resizeImage } from "../../lib/resizeImage";
import { Button } from "../ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "../ui/tooltip";
import { ImagePlus, Camera, Loader2, Info } from "lucide-react";

const PhotoUpload = ({ folder, id, onUploaded, label = "Upload photo" }) => {
  const { user } = useAuth();
  const fileInputRef = useRef(null);
  const cameraInputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");

  const handleFileChange = async (e) => {
    const files = Array.from(e.target.files);
    if (!files.length) return;

    setError("");
    setUploading(true);

    try {
      const uploaded = [];
      for (const file of files) {
        if (!file.type.startsWith("image/")) {
          setError("Only image files are allowed");
          continue;
        }
        if (file.size > 10 * 1024 * 1024) {
          setError("File size must be under 10MB");
          continue;
        }

        const result = await uploadPhoto(
          user.uid,
          folder,
          id,
          file,
          setProgress,
        );
        // Web-sized copy for the public website; skipped if the browser can't decode it
        const small = await resizeImage(file);
        const web = small
          ? await uploadPhoto(user.uid, folder, id, small, null, "web.jpg")
          : null;
        uploaded.push({
          url: result.url,
          path: result.path,
          ...(web && { webUrl: web.url, webPath: web.path }),
          label: "general",
          name: file.name,
          uploadedAt: new Date().toISOString(),
        });
      }
      if (uploaded.length > 0) onUploaded(uploaded);
    } catch (err) {
      console.error("Upload failed:", err);
      setError("Upload failed. Please try again.");
    } finally {
      setUploading(false);
      setProgress(0);
      if (fileInputRef.current) fileInputRef.current.value = "";
      if (cameraInputRef.current) cameraInputRef.current.value = "";
    }
  };

  const handleCameraClick = () => {
    setError("");
    cameraInputRef.current?.click();
  };

  return (
    <TooltipProvider>
      <div className="flex items-center gap-2">
        {/* Hidden file picker input */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={handleFileChange}
        />
        {/* Hidden camera input — capture="environment" uses rear camera */}
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={handleFileChange}
        />

        <Button
          type="button"
          variant="outline"
          size="sm"
          className="gap-2"
          disabled={uploading}
          onClick={() => fileInputRef.current?.click()}
        >
          {uploading ? (
            <>
              <Loader2 size={14} className="animate-spin" />
              Uploading {progress}%
            </>
          ) : (
            <>
              <ImagePlus size={14} />
              {label}
            </>
          )}
        </Button>

        {/* Camera button — mobile/tablet only */}
        <div className="flex items-center gap-1 md:hidden">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="gap-2"
            disabled={uploading}
            onClick={handleCameraClick}
          >
            <Camera size={14} />
            Camera
          </Button>

          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                className="text-muted-foreground hover:text-foreground transition-colors"
              >
                <Info size={14} />
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="max-w-55 text-center">
              If camera appears blank, go to iOS Settings → your browser → Camera and allow access.
            </TooltipContent>
          </Tooltip>
        </div>

        {error && (
          <p className="text-xs text-destructive">{error}</p>
        )}
      </div>
    </TooltipProvider>
  );
};

export default PhotoUpload;
