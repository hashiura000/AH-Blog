import type { ArticleImage } from "@/types";

const MAX_FILE_SIZE = 10 * 1024 * 1024; // アップロード前: 10MB
const MAX_DIMENSION = 1200; // リサイズ後の最大幅・高さ(px)
const JPEG_QUALITY = 0.7;
const MAX_ENCODED_KB = 500; // リサイズ後の Base64 サイズ上限

export class ImageProcessError extends Error {}

/** サイズ上限を超えるファイル名の一覧を返す */
export function findOversizedFiles(files: File[]): string[] {
  return files.filter((f) => f.size > MAX_FILE_SIZE).map((f) => f.name);
}

/**
 * HEIC/HEIF 形式かどうかを判定する。
 * iPhone の画像は拡張子が .jpg でも中身が HEIC の場合があるため、
 * ファイル先頭の ftyp ボックスのブランドも確認する。
 */
async function isHeic(file: File): Promise<boolean> {
  if (/\.hei[cf]$/i.test(file.name) || /^image\/hei[cf]$/.test(file.type)) {
    return true;
  }
  const header = new Uint8Array(await file.slice(4, 12).arrayBuffer());
  const boxType = String.fromCharCode(...header.slice(0, 4));
  const brand = String.fromCharCode(...header.slice(4, 8));
  return boxType === "ftyp" && /^(heic|heix|heif|mif1|msf1)$/.test(brand);
}

async function convertHeicToJpeg(file: File): Promise<File> {
  try {
    const heic2any = (await import("heic2any")).default;
    const converted = await heic2any({
      blob: file,
      toType: "image/jpeg",
      quality: 0.8,
    });
    const blob = Array.isArray(converted) ? converted[0] : converted;
    return new File([blob], file.name.replace(/\.hei[cf]$/i, ".jpg"), {
      type: "image/jpeg",
    });
  } catch {
    throw new ImageProcessError(`${file.name}: HEIC形式の変換に失敗しました`);
  }
}

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new ImageProcessError(`${file.name}: 画像の読み込みに失敗しました`));
    };
    img.src = url;
  });
}

/** 縦横比を保ったまま最大サイズに収め、JPEG の Data URL を返す */
async function resizeToDataUrl(file: File): Promise<string> {
  const img = await loadImage(file);
  const scale = Math.min(1, MAX_DIMENSION / img.width, MAX_DIMENSION / img.height);

  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);

  const ctx = canvas.getContext("2d");
  if (!ctx) throw new ImageProcessError("Canvas が利用できません");
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

  return canvas.toDataURL("image/jpeg", JPEG_QUALITY);
}

/** アップロードされたファイルを記事に埋め込める画像データに変換する */
export async function processImageFile(input: File): Promise<ArticleImage | null> {
  const file = (await isHeic(input)) ? await convertHeicToJpeg(input) : input;
  if (!file.type.startsWith("image/")) return null;

  const dataUrl = await resizeToDataUrl(file);
  const sizeKb = (dataUrl.length * 3) / 4 / 1024;
  if (sizeKb > MAX_ENCODED_KB) {
    throw new ImageProcessError(
      `${file.name}: リサイズ後もサイズが大きすぎます。より小さい画像を使用してください。`
    );
  }

  return {
    // crypto.randomUUID は非HTTPS環境（LAN内の実機確認など）で使えないため自前で生成
    id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`,
    url: dataUrl,
    alt: file.name.replace(/\.[^/.]+$/, ""),
  };
}
