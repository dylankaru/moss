"use client";

import * as React from "react";

import type { TPlaceholderElement } from "platejs";
import type { PlateElementProps } from "platejs/react";

import {
  PlaceholderPlugin,
  PlaceholderProvider,
  updateUploadHistory,
} from "@platejs/media/react";
import { FileArrowUpIcon, FilmStripIcon } from "@phosphor-icons/react";
import { KEYS } from "platejs";
import { PlateElement, useEditorPlugin, withHOC } from "platejs/react";
import { useFilePicker } from "use-file-picker";

import { cn } from "@/lib/utils";
import { useUploadFile } from "@/hooks/use-upload-file";
import { RecordIcon, ImageIcon, SpinnerIcon } from "@phosphor-icons/react";

const CONTENT: Record<
  string,
  {
    accept: string[];
    content: React.ReactNode;
    icon: React.ReactNode;
  }
> = {
  [KEYS.audio]: {
    accept: [
      "audio/mpeg",
      "audio/aac",
      "audio/opus",
      "audio/ogg",
      "audio/flac",
      "audio/alac",
      "audio/wav",
    ],
    content: "Add an audio file",
    icon: <RecordIcon strokeWidth={2} />,
  },
  [KEYS.file]: {
    accept: ["*"],
    content: "Add a file",
    icon: <FileArrowUpIcon />,
  },
  [KEYS.img]: {
    accept: [
      "image/png",
      "image/jpeg",
      "image/webp",
      "image/gif",
      "image/heif",
      "image/svg+xml",
      "image/heic",
    ],
    content: "Add an image",
    icon: <ImageIcon strokeWidth={2} />,
  },
  [KEYS.video]: {
    accept: [
      "video/mp4",
      "video/quicktime",
      "video/x-matroska",
      "video/webm",
      "video/x-msvideo",
    ],
    content: "Add a video",
    icon: <FilmStripIcon />,
  },
};

export const PlaceholderElement = withHOC(
  PlaceholderProvider,
  function PlaceholderElement(props: PlateElementProps<TPlaceholderElement>) {
    const { editor, element } = props;

    const { api } = useEditorPlugin(PlaceholderPlugin);

    const { isUploading, progress, uploadedFile, uploadFile, uploadingFile } =
      useUploadFile();

    const loading = isUploading && uploadingFile;

    const currentContent = CONTENT[element.mediaType];

    const isImage = element.mediaType === KEYS.img;

    const imageRef = React.useRef<HTMLImageElement>(null);

    const [hasUploadFailureOccured, setHasUploadFailureOccured] =
      React.useState(false);

    React.useEffect(() => {
      if (!hasUploadFailureOccured) return;

      const timer = setTimeout(() => setHasUploadFailureOccured(false), 3000);
      return () => clearTimeout(timer);
    }, [hasUploadFailureOccured]);

    function triggerUploadFailureUIUpdate() {
      setHasUploadFailureOccured(true);
    }

    const { openFilePicker } = useFilePicker({
      accept: currentContent.accept,
      multiple: true,
      onFilesSelected: ({ plainFiles: updatedFiles }) => {
        const firstFile = updatedFiles[0];
        const restFiles = updatedFiles.slice(1);

        replaceCurrentPlaceholder(firstFile);

        if (restFiles.length > 0) {
          editor.getTransforms(PlaceholderPlugin).insert.media(restFiles);
        }
      },
    });

    const replaceCurrentPlaceholder = React.useCallback(
      (file: File) => {
        if (
          element.mediaType !== KEYS.file &&
          !currentContent.accept.includes(file.type)
        ) {
          console.warn("Rejected file type:", file.type);
          triggerUploadFailureUIUpdate();
          api.placeholder.removeUploadingFile(element.id as string);
          return;
        }

        void uploadFile(file);
        api.placeholder.addUploadingFile(element.id as string, file);
      },
      [
        api.placeholder,
        currentContent,
        element.id,
        element.mediaType,
        uploadFile,
      ],
    );

    React.useEffect(() => {
      if (!uploadedFile) return;

      const path = editor.api.findPath(element);

      editor.tf.withoutSaving(() => {
        editor.tf.removeNodes({ at: path });

        const node = {
          children: [{ text: "" }],
          initialHeight: imageRef.current?.height,
          initialWidth: imageRef.current?.width,
          isUpload: true,
          name: element.mediaType === KEYS.file ? uploadedFile.name : "",
          placeholderId: element.id as string,
          type: element.mediaType!,
          url: uploadedFile.url,
        };

        editor.tf.insertNodes(node, { at: path });

        updateUploadHistory(editor, node);
      });

      api.placeholder.removeUploadingFile(element.id as string);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [uploadedFile, element.id]);

    // React dev mode will call React.useEffect twice
    const isReplaced = React.useRef(false);

    /** Paste and drop */
    React.useEffect(() => {
      if (isReplaced.current) return;

      isReplaced.current = true;
      const currentFiles = api.placeholder.getUploadingFile(
        element.id as string,
      );

      if (!currentFiles) return;

      replaceCurrentPlaceholder(currentFiles);

      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isReplaced]);

    // HERE
    return (
      <PlateElement className="my-1" {...props}>
        {(!loading || !isImage) && (
          <div
            className={cn(
              "flex cursor-pointer select-none items-center transition-colors duration-250 rounded-sm p-3 pr-9",
              !hasUploadFailureOccured
                ? "bg-muted hover:bg-primary/10"
                : "bg-red-400",
            )}
            onClick={() => !loading && openFilePicker()}
            contentEditable={false}
          >
            <div
              className={cn(
                "relative mr-3 flex [&_svg]:size-6 transition-colors duration-250",
                !hasUploadFailureOccured
                  ? "text-muted-foreground/80"
                  : "text-white/80",
              )}
            >
              {currentContent.icon}
            </div>
            <div
              className={cn(
                "whitespace-nowrap text-white text-sm transition-colors duration-250",
                !hasUploadFailureOccured
                  ? "text-muted-foreground"
                  : "text-white/80",
              )}
            >
              <div>
                {loading
                  ? uploadingFile?.name
                  : hasUploadFailureOccured
                    ? "Unsupported file type, try again."
                    : currentContent.content}
              </div>

              {loading && !isImage && (
                <div className="mt-1 flex items-center gap-1.5">
                  <div>{formatBytes(uploadingFile?.size ?? 0)}</div>
                  <div>–</div>
                  <div className="flex items-center">
                    <SpinnerIcon
                      strokeWidth={2}
                      className="mr-1 size-3.5 animate-spin text-muted-foreground"
                    />
                    {progress ?? 0}%
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {isImage && loading && (
          <ImageProgress
            file={uploadingFile}
            imageRef={imageRef}
            progress={progress}
          />
        )}

        {props.children}
      </PlateElement>
    );
  },
);

export function ImageProgress({
  className,
  file,
  imageRef,
  progress = 0,
}: {
  file: File;
  className?: string;
  imageRef?: React.RefObject<HTMLImageElement | null>;
  progress?: number;
}) {
  const [objectUrl, setObjectUrl] = React.useState<string | null>(null);

  React.useEffect(() => {
    const url = URL.createObjectURL(file);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Store the object URL tied to this File and revoke it on cleanup.
    setObjectUrl(url);

    return () => {
      URL.revokeObjectURL(url);
    };
  }, [file]);

  if (!objectUrl) {
    return null;
  }

  return (
    <div className={cn("relative", className)} contentEditable={false}>
      <img
        ref={imageRef}
        className="h-auto w-full rounded-sm object-cover"
        alt={file.name}
        src={objectUrl}
      />
      {progress < 100 && (
        <div className="absolute right-1 bottom-1 flex items-center space-x-2 rounded-full bg-black/50 px-1 py-0.5">
          <SpinnerIcon
            strokeWidth={2}
            className="size-3.5 animate-spin text-muted-foreground"
          />
          <span className="font-medium text-white text-xs">
            {Math.round(progress)}%
          </span>
        </div>
      )}
    </div>
  );
}

function formatBytes(
  bytes: number,
  opts: {
    decimals?: number;
    sizeType?: "accurate" | "normal";
  } = {},
) {
  const { decimals = 0, sizeType = "normal" } = opts;

  const sizes = ["Bytes", "KB", "MB", "GB", "TB"];
  const accurateSizes = ["Bytes", "KiB", "MiB", "GiB", "TiB"];

  if (bytes === 0) return "0 Byte";

  const i = Math.floor(Math.log(bytes) / Math.log(1024));

  return `${(bytes / 1024 ** i).toFixed(decimals)} ${
    sizeType === "accurate"
      ? (accurateSizes[i] ?? "Bytest")
      : (sizes[i] ?? "Bytes")
  }`;
}
