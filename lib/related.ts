import { getPosts, type Post } from "./posts";
import { formatDate } from "./utils";

export interface RelatedPost {
  id: string;
  title: string;
  description: string;
  published: string;
  category: string;
  tags: string[];
}

/**
 * 将文章 frontmatter 中声明的 related ID 解析为可展示的关联文章数据。
 * 保持作者填写顺序，自动去重并跳过自身、不存在、草稿或已删除的文章。
 */
export function resolveRelatedPosts(
  relatedIds: string[],
  currentPostId: string,
  allPosts: Post[] = getPosts(),
): RelatedPost[] {
  if (!relatedIds || relatedIds.length === 0) return [];

  const postsById = new Map(allPosts.map((post) => [post.id, post]));
  const seen = new Set<string>();
  const related: RelatedPost[] = [];

  for (const id of relatedIds) {
    if (seen.has(id)) continue;
    seen.add(id);

    if (id === currentPostId) {
      console.warn(
        `[related] Post "${currentPostId}" lists itself in related; skipped.`,
      );
      continue;
    }

    const post = postsById.get(id);
    if (!post) {
      console.warn(
        `[related] Post "${currentPostId}" references "${id}", which does not exist, is a draft, or was deleted; skipped.`,
      );
      continue;
    }

    related.push({
      id: post.id,
      title: post.title,
      description: post.description,
      published: formatDate(post.published),
      category: post.category,
      tags: post.tags,
    });
  }

  return related;
}
