"use client";

import React, { useRef, useState } from "react";
import { UploadSimple, CheckCircle, WarningCircle } from "@phosphor-icons/react";
import { compressImageForUpload } from "@/lib/image-compress";

interface CompressedImageUploaderProps {
  folder?: "products" | "hero" | "editorial" | "brand";
  maxWidth?: number;
  label?: string;
  onUploaded: (publicUrl: string) => void;
}

export function CompressedImageUploader({
  folder = "products",
  maxWidth = 1080,
  label = "Upload image (auto WebP compression)",
  onUploaded,
}: CompressedImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setErrorMsg("");
    setStatusMsg("");
    setBusy(true);

    try {
      for (const rawFile of Array.from(files)) {
        const compressed = await compressImageForUpload(rawFile, {
          maxWidth,
          quality: 0.88,
        });

        const formData = new FormData();
        formData.append("file", compressed.file);
        formData.append("folder", folder);

        const res = await fetch("/api/admin/storage/upload", {
          method: "POST",
          body: formData,
        });
        const data = (await res.json()) as {
          publicUrl?: string;
          error?: string;
        };

        if (!res.ok || !data.publicUrl) {
          throw new Error(data.error || "Storage upload failed");
        }

        const origKb = (compressed.originalBytes / 1024).toFixed(0);
        const newKb = (compressed.compressedBytes / 1024).toFixed(0);
        setStatusMsg(
          `Uploaded ${compressed.width}×${compressed.height} WebP (${origKb}KB -> ${newKb}KB, -${compressed.savedPercent}%)`
        );
        onUploaded(data.publicUrl);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <div className="flex flex-col gap-1.5">
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={(e) => handleFiles(e.target.files)}
        className="hidden"
      />
      <button
        type="button"
        disabled={busy}
        onClick={() => inputRef.current?.click()}
        className="inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-dashed border-[#42050A]/45 bg-[#FAF7F2] hover:bg-[#EFE6D8] text-xs font-medium text-[#42050A] transition-colors cursor-pointer disabled:opacity-50"
      >
        <UploadSimple size={15} />
        <span>{busy ? "Compressing & uploading..." : label}</span>
      </button>

      {statusMsg && (
        <p className="inline-flex items-center gap-1 text-[11px] text-[#1D5C31]">
          <CheckCircle size={13} weight="fill" />
          <span>{statusMsg}</span>
        </p>
      )}
      {errorMsg && (
        <p className="inline-flex items-center gap-1 text-[11px] text-[#8B1A22]">
          <WarningCircle size={13} weight="fill" />
          <span>{errorMsg}</span>
        </p>
      )}
    </div>
  );
}
