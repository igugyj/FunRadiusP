"use client";

import { useEffect, useState } from "react";
import { useLanguage } from "@/lib/i18n";
import { normalizeFriends, type Friend } from "@/lib/friends-normalize";
import FriendCard from "@/components/ui/FriendCard";
import Pagination from "@/components/ui/Pagination";
import GlobalDialog from "@/components/ui/GlobalDialog";
import PageTitle from "@/components/ui/PageTitle";

interface FriendsPageClientProps {
  initialFriends: Friend[];
}

const DEFAULT_ITEMS_PER_PAGE = 24;
const parsedItemsPerPage = Number.parseInt(
  process.env.NEXT_PUBLIC_FRIENDS_ITEMS_PER_PAGE || "",
  10,
);
const ITEMS_PER_PAGE =
  Number.isFinite(parsedItemsPerPage) && parsedItemsPerPage > 0
    ? parsedItemsPerPage
    : DEFAULT_ITEMS_PER_PAGE;
const REFRESH_TIMEOUT_MS = 10000;

function shuffleFriends(list: Friend[]): Friend[] {
  const shuffled = [...list];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

function getFriendSignature(friend: Friend): string {
  return JSON.stringify([
    friend.name,
    friend.link,
    friend.description,
    friend.avatar,
  ]);
}

function areFriendListsEqual(a: Friend[], b: Friend[]): boolean {
  if (a.length !== b.length) return false;
  const aSignatures = a.map(getFriendSignature).sort();
  const bSignatures = b.map(getFriendSignature).sort();
  return aSignatures.every(
    (signature, index) => signature === bSignatures[index],
  );
}

export default function FriendsPageClient({
  initialFriends,
}: FriendsPageClientProps) {
  const { t } = useLanguage();
  const [friends, setFriends] = useState<Friend[]>(initialFriends);
  const [currentPage, setCurrentPage] = useState(1);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  useEffect(() => {
    setFriends((prev) => shuffleFriends(prev));
  }, []);

  useEffect(() => {
    const friendsUrl = process.env.NEXT_PUBLIC_FRIENDS_JSON_URL;
    if (!friendsUrl) {
      return;
    }

    const controller = new AbortController();
    const timeoutId = window.setTimeout(
      () => controller.abort(),
      REFRESH_TIMEOUT_MS,
    );
    let cancelled = false;

    const refreshFriends = async () => {
      try {
        const response = await fetch(friendsUrl, {
          redirect: "follow",
          cache: "no-store",
          signal: controller.signal,
        });

        if (!response.ok) {
          return;
        }

        const text = (await response.text()).replace(/^\uFEFF/, "");
        if (!text.trim()) {
          return;
        }

        let payload: unknown;
        try {
          payload = JSON.parse(text);
        } catch {
          return;
        }

        const nextFriends = normalizeFriends(payload);
        if (!nextFriends || cancelled) {
          return;
        }

        setFriends((prev) =>
          areFriendListsEqual(prev, nextFriends)
            ? prev
            : shuffleFriends(nextFriends),
        );
        setCurrentPage((page) => {
          const totalPages = Math.max(
            1,
            Math.ceil(nextFriends.length / ITEMS_PER_PAGE),
          );
          return Math.min(page, totalPages);
        });
      } catch {
        // Keep the build-time snapshot when the remote source is unavailable.
      } finally {
        window.clearTimeout(timeoutId);
      }
    };

    refreshFriends();

    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, []);

  const totalPages = Math.ceil(friends.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const endIndex = startIndex + ITEMS_PER_PAGE;
  const paginatedFriends = friends.slice(startIndex, endIndex);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="max-w-6xl mx-auto">
      <div className="flex justify-between items-center mb-8">
        <PageTitle translationKey="friends.title" />
        <button
          onClick={() => setIsDialogOpen(true)}
          className="px-4 py-2 rounded-lg transition-all hover:opacity-80"
          style={{
            backgroundColor: "var(--primary)",
            color: "white",
          }}
        >
          {t("friends.howToAdd")}
        </button>
      </div>

      {friends.length === 0 && (
        <div className="text-center py-12">
          <div className="card p-6">
            <p className="text-lg" style={{ color: "var(--text)" }}>
              {t("friends.empty")}
            </p>
          </div>
        </div>
      )}

      {friends.length > 0 && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
            {paginatedFriends.map((friend, index) => (
              <div
                key={`${friend.name}-${friend.link[0]}-${friend.avatar}-${index}`}
                className="entrance"
                style={{ animationDelay: `${index * 20}ms` }}
              >
                <FriendCard friend={friend} />
              </div>
            ))}
          </div>

          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={handlePageChange}
          />
        </>
      )}

      {/* 添加友链对话框 */}
      <GlobalDialog open={isDialogOpen} onClose={() => setIsDialogOpen(false)}>
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold" style={{ color: "var(--text)" }}>
            {t("friends.dialogTitle")}
          </h2>
          <button
            onClick={() => setIsDialogOpen(false)}
            className="text-2xl"
            style={{ color: "var(--text)" }}
          >
            &times;
          </button>
        </div>

        <div className="space-y-4">
          <div className="space-y-2">
            <a
              href="https://github.com/igugyj/pblog-comments/issues/new?template=friend-link-request.yml"
              target="_blank"
              rel="noopener noreferrer"
              className="block p-4 rounded-lg transition-all hover:opacity-80"
              style={{
                backgroundColor: "var(--secondary)",
                color: "var(--text)",
              }}
            >
              <h3 className="font-semibold">{t("friends.dialogIssue")}</h3>
            </a>
            <a
              href="https://github.com/igugyj/pblog-comments/pulls"
              target="_blank"
              rel="noopener noreferrer"
              className="block p-4 rounded-lg transition-all hover:opacity-80"
              style={{
                backgroundColor: "var(--secondary)",
                color: "var(--text)",
              }}
            >
              <h3 className="font-semibold">{t("friends.dialogPR")}</h3>
            </a>
            <a
              href="mailto:hello@pg25-lsae.eu.org"
              className="block p-4 rounded-lg transition-all hover:opacity-80"
              style={{
                backgroundColor: "var(--secondary)",
                color: "var(--text)",
              }}
            >
              <h3 className="font-semibold">{t("friends.dialogEmail")}</h3>
            </a>
            <a
              href="/about"
              target="_blank"
              rel="noopener noreferrer"
              className="block p-4 rounded-lg transition-all hover:opacity-80"
              style={{
                backgroundColor: "var(--secondary)",
                color: "var(--text)",
              }}
            >
              <h3 className="font-semibold">{t("friends.dialogOther")}</h3>
            </a>
          </div>

          <div className="mt-6">
            <h3 className="font-semibold mb-2" style={{ color: "var(--text)" }}>
              {t("friends.dialogDataFormat")}
            </h3>
            <pre
              className="p-4 rounded-lg text-sm overflow-x-auto"
              style={{ backgroundColor: "var(--secondary)" }}
            >
              {`{
  "name": "Pfolg",
  "link": ["https://igugyj.github.io","https://github.com/igugyj"],
  "description": "Seeking between the ebb and flow of binary tides.",
  "avatar": "https://avatars.githubusercontent.com/u/237149328"
}`}
            </pre>
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            onClick={() => setIsDialogOpen(false)}
            className="px-4 py-2 rounded-lg transition-all hover:opacity-80"
            style={{
              backgroundColor: "var(--primary)",
              color: "white",
            }}
          >
            {t("common.close")}
          </button>
        </div>
      </GlobalDialog>
    </div>
  );
}
