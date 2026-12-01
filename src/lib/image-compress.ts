"use client";

export interface CompressionOptions {
  maxWidth?: number;
  quality?: number;
}

export interface CompressedUploadResult {
  file: File;
  originalBytes: number;
  compressedBytes: number;
  width: number;
  height: number;
  savedPercent: number;
}

/**
 * Compresses product/hero images in the browser to high-clarity WebP
 * using crisp Lanczos/bicubic canvas resampling before uploading to Supabase Storage.
 * Keeps egress and storage well within Supabase Free limits without losing visible detail.
 */
export async function compressImageForUpload(
  file: File,
  options: CompressionOptions = {}
): Promise<CompressedUploadResult> {
  const maxWidth = options.maxWidth ?? 1080;
  const quality = options.quality ?? 0.88;
  const originalBytes = file.size;

  const bitmap = await createImageBitmap(file);
  try {
    const origW = bitmap.width;
    const origH = bitmap.height;
    const scale = origW > maxWidth ? maxWidth / origW : 1;
    const targetW = Math.max(1, Math.round(origW * scale));
    const targetH = Math.max(1, Math.round(origH * scale));

    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return {
        file,
        originalBytes,
        compressedBytes: originalBytes,
        width: origW,
        height: origH,
        savedPercent: 0,
      };
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(bitmap, 0, 0, targetW, targetH);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), "image/webp", quality)
    );

    if (!blob) {
      return {
        file,
        originalBytes,
        compressedBytes: originalBytes,
        width: origW,
        height: origH,
        savedPercent: 0,
      };
    }

    // If re-encoding didn't shrink an already compact WebP/JPEG within max width, keep original
    if (blob.size >= originalBytes && origW <= maxWidth) {
      return {
        file,
        originalBytes,
        compressedBytes: originalBytes,
        width: origW,
        height: origH,
        savedPercent: 0,
      };
    }

    const baseName = file.name.replace(/\.[^.]+$/, "");
    const compressedFile = new File([blob], `${baseName}.webp`, {
      type: "image/webp",
      lastModified: Date.now(),
    });

    const savedPercent = Math.max(
      0,
      Math.round(((originalBytes - compressedFile.size) / originalBytes) * 100)
    );

    return {
      file: compressedFile,
      originalBytes,
      compressedBytes: compressedFile.size,
      width: targetW,
      height: targetH,
      savedPercent,
    };
  } finally {
    bitmap.close();
  }
}
