export interface Friend {
  name: string;
  link: string[];
  description: string;
  avatar: string;
}

function normalizeLink(value: unknown): string | null {
  if (typeof value !== "string") return null;

  const trimmed = value.trim();
  if (!trimmed) return null;

  try {
    const url = new URL(trimmed);
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      return null;
    }
    return trimmed;
  } catch {
    return null;
  }
}

function normalizeFriend(value: unknown): Friend | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }

  const record = value as Record<string, unknown>;
  const name = typeof record.name === "string" ? record.name.trim() : "";
  if (!name) return null;

  const rawLinks = Array.isArray(record.link) ? record.link : [record.link];
  const links = Array.from(
    new Set(
      rawLinks
        .map(normalizeLink)
        .filter((link): link is string => link !== null),
    ),
  );
  if (links.length === 0) return null;

  const description =
    typeof record.description === "string" ? record.description.trim() : "";
  const avatar = typeof record.avatar === "string" ? record.avatar.trim() : "";

  return { name, link: links, description, avatar };
}

/**
 * Normalize the remote friends payload.
 *
 * Returns null when the payload shape is invalid, or when it contains entries
 * but none of them survive validation. In that case callers should keep their
 * existing data instead of replacing it with an empty list.
 */
export function normalizeFriends(payload: unknown): Friend[] | null {
  const list = Array.isArray(payload)
    ? payload
    : payload && typeof payload === "object"
      ? [payload]
      : null;

  if (!list) return null;

  const friends = list
    .map(normalizeFriend)
    .filter((friend): friend is Friend => friend !== null);

  if (list.length > 0 && friends.length === 0) {
    return null;
  }

  return friends;
}
