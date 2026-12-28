"use client";

import Link from "next/link";
import { useLanguage } from "@/lib/i18n";
import type { RelatedPost } from "@/lib/related";

interface RelatedPostsProps {
  posts: RelatedPost[];
}

export default function RelatedPosts({ posts }: RelatedPostsProps) {
  const { t } = useLanguage();

  if (posts.length === 0) return null;

  return (
    <section className="mb-12" aria-labelledby="related-posts-title">
      <h2
        id="related-posts-title"
        className="text-lg font-semibold mb-4 flex items-center gap-2"
        style={{ color: "var(--primary)" }}
      >
        <span
          className="inline-block w-1 h-5 rounded-full"
          style={{ backgroundColor: "var(--primary)" }}
        />
        {t("posts.relatedPosts")}
      </h2>
      <div className="flex flex-col gap-3">
        {posts.map((post) => (
          <Link
            key={post.id}
            href={`/posts/${post.id}`}
            className="related-post-card group"
          >
            <div className="flex w-full flex-col gap-2 p-4 sm:flex-row sm:items-center sm:gap-4">
              <div className="min-w-0 flex-1">
                <h3 className="text-base font-semibold mb-1 text-text group-hover:text-primary transition-colors line-clamp-2">
                  {post.title}
                </h3>
                {post.description && (
                  <p
                    className="text-sm line-clamp-2"
                    style={{ color: "var(--text)", opacity: 0.75 }}
                  >
                    {post.description}
                  </p>
                )}
              </div>
              <div
                className="flex items-center gap-2 text-xs shrink-0"
                style={{ color: "var(--text)", opacity: 0.6 }}
              >
                <span>{post.published}</span>
                {post.category && (
                  <>
                    <span>·</span>
                    <span>{post.category}</span>
                  </>
                )}
              </div>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
