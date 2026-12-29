import React from "react";
import { ImageUp, Loader2 } from "lucide-react";
import { cn } from "@/ui";
import { t } from "@/i18n";

// Image picker (click or drop) for an avatar or a logo. There is no upload: the image is resized in the browser
// (256×256 at most, under 64 KB) and given as a `data:` URL, saved with the rest of the form.
// image: current url; onChange(dataUrl) once resized, onChange("") when removed
const MAX_DIMENSION = 256;
const MAX_BYTES = 64 * 1024;
const MIME_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];
const QUALITIES = [0.9, 0.8, 0.7, 0.55, 0.4];

const loadImage = (file) =>
  new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("unreadable image"));
    };
    img.src = url;
  });

// Size in bytes of the content of a base64 data: URL
const dataUrlBytes = (dataUrl) => Math.ceil(((dataUrl.length - dataUrl.indexOf(",") - 1) * 3) / 4);

// Square thumbnail (center crop) of the image, as a WebP or JPEG data: URL under MAX_BYTES
export const resizeImage = async (file) => {
  const img = await loadImage(file);
  const side = Math.min(img.naturalWidth, img.naturalHeight);
  if (!side) {
    throw new Error("empty image");
  }
  let dimension = Math.min(MAX_DIMENSION, side);

  while (dimension >= 64) {
    const canvas = document.createElement("canvas");
    canvas.width = dimension;
    canvas.height = dimension;
    const context = canvas.getContext("2d");
    // JPEG has no transparency: transparent logos get a white background
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, dimension, dimension);
    context.drawImage(
      img,
      (img.naturalWidth - side) / 2,
      (img.naturalHeight - side) / 2,
      side,
      side,
      0,
      0,
      dimension,
      dimension
    );
    for (const type of ["image/webp", "image/jpeg"]) {
      for (const quality of QUALITIES) {
        const dataUrl = canvas.toDataURL(type, quality);
        // A browser that cannot encode the type answers with a PNG
        if (dataUrl.startsWith(`data:${type}`) && dataUrlBytes(dataUrl) <= MAX_BYTES) {
          return dataUrl;
        }
      }
    }
    dimension = Math.round(dimension * 0.75);
  }
  throw new Error("image too heavy");
};

const ImageUpload = ({ image, onChange, label: givenLabel, shape = "square" }) => {
  const label = givenLabel || t("Upload an image");
  const [dragging, setDragging] = React.useState(false);
  const [working, setWorking] = React.useState(false);
  const [error, setError] = React.useState("");
  const inputRef = React.useRef(null);

  const pick = (file) => {
    setError("");
    if (!file) {
      return;
    }
    if (!MIME_TYPES.includes(file.type)) {
      setError(t("The image must be a PNG, JPEG, WebP or GIF file"));
      return;
    }
    setWorking(true);
    resizeImage(file)
      .then((dataUrl) => onChange(dataUrl))
      .catch(() => setError(t("The image could not be read, please try another one")))
      .finally(() => setWorking(false));
  };

  const onDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    pick(e.dataTransfer.files && e.dataTransfer.files[0]);
  };

  const linkClass =
    "cursor-pointer border-0 bg-transparent p-0 font-sans text-sm font-medium text-primary-hover hover:underline";

  return (
    <div>
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={() => inputRef.current && inputRef.current.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          aria-label={label}
          className={cn(
            "relative flex size-16 shrink-0 cursor-pointer items-center justify-center overflow-hidden border border-dashed bg-sidebar p-0 text-muted hover:border-border-strong hover:text-foreground",
            shape === "circle" ? "rounded-full" : "rounded-lg",
            dragging ? "border-primary bg-primary-soft" : "border-border-strong",
            image && !working && "border-solid border-border"
          )}
        >
          {working ? (
            <Loader2 className="size-5 animate-spin" aria-hidden="true" />
          ) : image ? (
            <img src={image} alt="" className="size-full object-cover" />
          ) : (
            <ImageUp className="size-5" aria-hidden="true" />
          )}
        </button>
        <div className="text-sm">
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => inputRef.current && inputRef.current.click()} className={linkClass}>
              {image ? t("Change the image") : label}
            </button>
            {image && !working && (
              <button type="button" onClick={() => onChange("")} className={cn(linkClass, "text-subtle")}>
                {t("Remove")}
              </button>
            )}
          </div>
          <div className="text-xs text-muted">
            {t("Cropped to a square and resized to {size}×{size}. You can also drop it on the image.", {
              size: MAX_DIMENSION,
            })}
          </div>
          {error && <div className="mt-1 text-xs text-danger-text">{error}</div>}
        </div>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept={MIME_TYPES.join(",")}
        className="hidden"
        onChange={(e) => {
          pick(e.target.files && e.target.files[0]);
          e.target.value = "";
        }}
      />
    </div>
  );
};

export default ImageUpload;
