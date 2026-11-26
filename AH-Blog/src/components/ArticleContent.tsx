/* eslint-disable @next/next/no-img-element -- 画像は Data URL で保存されているため next/image は使わない */
import type { ArticleImage } from "@/types";
import { parseHttpUrl, toYouTubeEmbedUrl } from "@/lib/url";

/** 本文中の埋め込みタグ: [image:ID] / [video:URL] */
const EMBED_TAG = /(\[(?:image|video):[^\]]+\])/;
const IMAGE_TAG = /^\[image:([^\]]+)\]$/;
const VIDEO_TAG = /^\[video:([^\]]+)\]$/;

/** 一覧表示用に本文から埋め込みタグを取り除く */
export const stripEmbedTags = (content: string) =>
  content.replace(/\[(?:image|video):[^\]]+\]/g, "");

interface ArticleContentProps {
  content: string;
  images: ArticleImage[];
}

/** 記事本文を、埋め込みタグを画像・動画に展開して表示する */
export default function ArticleContent({ content, images }: ArticleContentProps) {
  const imageMap = new Map(images.map((img) => [img.id, img]));

  return (
    <div className="prose prose-lg max-w-none space-y-4">
      {content.split(EMBED_TAG).map((part, index) => {
        const imageId = part.match(IMAGE_TAG)?.[1];
        if (imageId) {
          const image = imageMap.get(imageId);
          return image ? <EmbeddedImage key={index} image={image} /> : null;
        }

        const videoUrl = part.match(VIDEO_TAG)?.[1];
        if (videoUrl) return <EmbeddedVideo key={index} url={videoUrl.trim()} />;

        return part ? (
          <p
            key={index}
            className="text-gray-700 whitespace-pre-wrap leading-relaxed text-base sm:text-lg"
          >
            {part}
          </p>
        ) : null;
      })}
    </div>
  );
}

function EmbeddedImage({ image }: { image: ArticleImage }) {
  return (
    <figure className="my-6 rounded-xl overflow-hidden">
      <img src={image.url} alt={image.alt} className="w-full h-auto object-contain" />
      {image.alt && (
        <figcaption className="text-sm text-gray-500 text-center py-2 bg-gray-50">
          {image.alt}
        </figcaption>
      )}
    </figure>
  );
}

function EmbeddedVideo({ url: rawUrl }: { url: string }) {
  const url = parseHttpUrl(rawUrl);
  if (!url) return null;

  const youtubeEmbedUrl = toYouTubeEmbedUrl(url);
  if (youtubeEmbedUrl) {
    return (
      <div className="my-6 aspect-video rounded-xl overflow-hidden bg-black">
        <iframe
          src={youtubeEmbedUrl}
          title="Embedded video"
          className="w-full h-full"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
      </div>
    );
  }

  if (/\.(mp4|webm|ogg)$/i.test(url.pathname)) {
    return (
      <div className="my-6 rounded-xl overflow-hidden bg-black">
        <video controls className="w-full h-auto" src={url.href}>
          お使いのブラウザは動画再生に対応していません。
        </video>
      </div>
    );
  }

  return (
    <p className="text-sm text-indigo-600 underline break-all my-4">
      <a href={url.href} target="_blank" rel="noopener noreferrer">
        動画リンクを開く
      </a>
    </p>
  );
}
