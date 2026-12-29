import { toDateKey } from "./logs";

export type PreparedPhoto = { full: Blob; thumb: Blob };
export type PhotoMeta = { date: string | null; lat: number | null; lng: number | null };

async function resize(source: ImageBitmap, maxEdge: number, quality: number): Promise<Blob> {
  const scale = Math.min(1, maxEdge / Math.max(source.width, source.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(source.width * scale);
  canvas.height = Math.round(source.height * scale);
  canvas.getContext("2d")!.drawImage(source, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("resize failed"))), "image/jpeg", quality),
  );
}

/** 送信と保存のためにJPEGへ縮小する。位置情報などのEXIFはここで落ちる */
export async function preparePhoto(file: File): Promise<PreparedPhoto> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  try {
    return { full: await resize(bitmap, 1600, 0.85), thumb: await resize(bitmap, 480, 0.8) };
  } finally {
    bitmap.close();
  }
}

/** 撮影日と撮影場所。写真に残っていなければ null */
export async function readPhotoMeta(file: File): Promise<PhotoMeta> {
  try {
    const { default: exifr } = await import("exifr");
    const [tags, gps] = await Promise.all([exifr.parse(file, ["DateTimeOriginal"]), exifr.gps(file)]);
    const taken = tags?.DateTimeOriginal;
    return {
      date: taken instanceof Date && !Number.isNaN(+taken) ? toDateKey(taken) : null,
      lat: gps?.latitude ?? null,
      lng: gps?.longitude ?? null,
    };
  } catch {
    return { date: null, lat: null, lng: null };
  }
}
