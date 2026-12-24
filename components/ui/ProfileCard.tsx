"use client";
// components/ProfileCard.tsx
import { useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { FaGithub, FaSteam, FaFirefox, FaTelegram } from "react-icons/fa";
// 从 react-icons/si (Simple Icons) 导入品牌图标
import { SiBilibili, SiGitee, SiNeteasecloudmusic } from "react-icons/si";
import { HiSquares2X2, HiChevronDown, HiChevronUp } from "react-icons/hi2";

const icon_size = 20;

type ContactItem = {
  id: string;
  href: string;
  title: string;
  color: string;
  icon: ReactNode;
};

const contactLinkStyle: CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  gap: 8,
  textDecoration: "none",
  fontWeight: 500,
  padding: "12px 12px",
  borderRadius: 40,
};

// 所有联系方式配置
const CONTACTS = {
  github: {
    id: "github",
    href: "https://github.com/igugyj",
    title: "GitHub",
    color: "#24292f",
    icon: <FaGithub size={icon_size} />,
  },
  bilibili: {
    id: "bilibili",
    href: "https://space.bilibili.com/515553532",
    title: "Bilibili",
    color: "#00A1D6",
    icon: <SiBilibili size={icon_size} />,
  },
  netease: {
    id: "netease",
    href: "https://music.163.com/#/user/home?id=3269302830",
    title: "Netease Cloud Music",
    color: "#C20C0C",
    icon: <SiNeteasecloudmusic size={icon_size} />,
  },
  telegram: {
    id: "telegram",
    href: "https://t.me/sakiuuidf",
    title: "Telegram",
    color: "#26A5E4",
    icon: <FaTelegram size={icon_size} />,
  },
  firefox: {
    id: "firefox",
    href: "https://addons.mozilla.org/firefox/user/19971628/",
    title: "Firefox",
    color: "#FF7139",
    icon: <FaFirefox size={icon_size} />,
  },
  greasyfork: {
    id: "greasyfork",
    href: "https://greasyfork.org/users/1617386/",
    title: "GreasyFork",
    color: "#670000",
    icon: (
      <img
        src="https://greasyfork.org/vite/assets/blacklogo16-DftkYuVe.png"
        alt="Greasy Fork"
        width={icon_size}
        height={icon_size}
        style={{ display: "block", flexShrink: 0 }}
      />
    ),
  },
  bangumi: {
    id: "bangumi",
    href: "https://bgm.tv/user/1203969",
    title: "Bangumi",
    color: "#F091C9",
    icon: (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width={icon_size}
        height={icon_size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M5.5 17.5V6.5L12 13l6.5-6.5v11" />
      </svg>
    ),
  },
  steam: {
    id: "steam",
    href: "https://steamcommunity.com/profiles/76561199677607305/",
    title: "Steam",
    color: "#1b2838",
    icon: <FaSteam size={icon_size} />,
  },
  worksGallery: {
    id: "works-gallery",
    href: "https://worksgallery.pages.dev/",
    title: "My Works Gallery",
    color: "#2d6a4f",
    icon: <HiSquares2X2 size={icon_size} />,
  },
  gitee: {
    id: "gitee",
    href: "https://gitee.com/Pfolg",
    title: "Gitee",
    color: "#c71d23",
    icon: <SiGitee size={icon_size} />,
  },
} satisfies Record<string, ContactItem>;

// 折叠状态下第一行固定显示的 4 个常用联系方式
const COMMON_CONTACTS: ContactItem[] = [
  CONTACTS.github,
  CONTACTS.bilibili,
  CONTACTS.netease,
  CONTACTS.telegram,
];

// 展开区手动分行：每行内部居中，图标较多时可自行拆行（如 8 个拆成 4 + 4）
const EXPANDED_ROWS: ContactItem[][] = [
  [
    CONTACTS.bangumi,
    CONTACTS.steam,
    CONTACTS.firefox,
    CONTACTS.greasyfork,
    CONTACTS.worksGallery,
    CONTACTS.gitee,
  ],
];

function ContactLink({ item }: { item: ContactItem }) {
  return (
    <a
      href={item.href}
      title={item.title}
      target="_blank"
      rel="noopener noreferrer"
      style={{ ...contactLinkStyle, color: item.color }}
    >
      {item.icon}
    </a>
  );
}

export default function ProfileCard() {
  const [expanded, setExpanded] = useState(false);

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        maxWidth: 900,
        margin: "20px auto",
        padding: 12,
      }}
    >
      {/* 头像控制 起 */}
      {/* 模式一：视频 */}
      {/* <div style={{ marginBottom: 24 }}>
        <video
          src="/fln.mp4"
          autoPlay
          muted
          loop
          playsInline
          controlsList="nodownload" // 隐藏下载按钮
          onContextMenu={(e) => e.preventDefault()} // 禁用右键菜单
          style={{
            width: 200,
            height: 200,
            borderRadius: 20,
            objectFit: "cover",
            boxShadow: "0 8px 20px rgba(0,0,0,0.1)",
            border: "1px solid #e9edf2",
          }}
        />
      </div> */}
      {/* 模式二：picture */}
      <div style={{ marginBottom: 24 }}>
        <img
          src="/ppp.png"
          alt="profile"
          style={{
            width: 200,
            height: 200,
            borderRadius: 20,
            objectFit: "cover",
            // boxShadow: "0 8px 20px rgba(0,0,0,0.1)",
            // border: "1px solid #e9edf2",
          }}
        />
      </div>
      {/* 头像控制 末 */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 12,
          backgroundColor: "var(--light-gradient-mid)",
          borderRadius: 40,
        }}
      >
        {/* 第一行：4 个常用联系方式 + 最右侧展开/收起按钮 */}
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "12px 18px",
            justifyContent: "center",
          }}
        >
          {COMMON_CONTACTS.map((item) => (
            <ContactLink key={item.id} item={item} />
          ))}
          <button
            type="button"
            title={expanded ? "收起" : "展开更多"}
            aria-label={expanded ? "收起更多联系方式" : "展开更多联系方式"}
            aria-expanded={expanded}
            onClick={() => setExpanded((v) => !v)}
            style={{
              ...contactLinkStyle,
              background: "transparent",
              border: "none",
              cursor: "pointer",
              color: "#6b7280",
            }}
          >
            {expanded ? (
              <HiChevronUp size={icon_size} />
            ) : (
              <HiChevronDown size={icon_size} />
            )}
          </button>
        </div>

        {/* 展开区：按 EXPANDED_ROWS 手动分行，每行居中 */}
        {expanded &&
          EXPANDED_ROWS.map((row, index) => (
            <div
              key={index}
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "12px 18px",
                justifyContent: "center",
              }}
            >
              {row.map((item) => (
                <ContactLink key={item.id} item={item} />
              ))}
            </div>
          ))}
      </div>
    </div>
  );
}
