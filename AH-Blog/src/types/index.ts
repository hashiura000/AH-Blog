export type ArticleStatus = "published" | "draft";

export interface ArticleImage {
  id: string;
  url: string;
  alt: string;
}

export interface Article {
  id: string;
  title: string;
  content: string;
  status: ArticleStatus;
  createdAt: string | null;
  updatedAt: string | null;
  images: ArticleImage[];
}

/** 記事作成・更新時に送信するデータ */
export type ArticleInput = Pick<Article, "title" | "content" | "status" | "images">;

export interface CommentReply {
  commentId: string;
  name: string;
  content: string;
}

export interface Comment {
  id: string;
  articleId: string;
  name: string;
  content: string;
  createdAt: string | null;
  deleted: boolean;
  replyTo?: CommentReply;
}

export interface Paginated {
  total: number;
  page: number;
  totalPages: number;
}

export interface ArticlesResponse extends Paginated {
  articles: Article[];
}

export interface CommentsResponse extends Paginated {
  comments: Comment[];
}

export interface PageViewData {
  path: string;
  count: number;
  uniqueIpCount: number;
  lastUpdated: string | null;
}
