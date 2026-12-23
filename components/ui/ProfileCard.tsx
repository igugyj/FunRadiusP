"use client";
// components/ProfileCard.tsx
import { FaGithub, FaSteam, FaFirefox } from "react-icons/fa";
// 从 react-icons/si (Simple Icons) 导入品牌图标
import { SiBilibili, SiGitee, SiNeteasecloudmusic } from "react-icons/si";
import { HiSquares2X2 } from "react-icons/hi2";

export default function ProfileCard() {
  let icon_size = 20;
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
      {/* 模式二：GIF */}
      <div style={{ marginBottom: 24 }}>
        <img
          src="/gif.gif"
          alt="profile"
          style={{
            width: 200,
            height: 200,
            borderRadius: 20,
            objectFit: "cover",
            boxShadow: "0 8px 20px rgba(0,0,0,0.1)",
            border: "1px solid #e9edf2",
          }}
        />
      </div>
      {/* 头像控制 末 */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "12px 18px",
          justifyContent: "center",
          backgroundColor: "var(--light-gradient-mid)",
          borderRadius: 40,
        }}
      >
        {/* GitHub - 保持不变，使用 Font Awesome */}
        <a
          href="https://github.com/igugyj"
          title="GitHub"
          target="_blank"
          rel="noopener noreferrer"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            textDecoration: "none",
            fontWeight: 500,
            padding: "12px 12px",
            borderRadius: 40,
            color: "#24292f",
          }}
        >
          <FaGithub size={icon_size} />
        </a>
        {/* Bilibili - 使用 Simple Icons 的 SiBilibili */}
        <a
          href="https://space.bilibili.com/515553532"
          title="Bilibili"
          target="_blank"
          rel="noopener noreferrer"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            textDecoration: "none",
            fontWeight: 500,
            padding: "12px 12px",
            borderRadius: 40,
            color: "#00A1D6",
          }}
        >
          <SiBilibili size={icon_size} />
        </a>
        {/* 网易云音乐 - 使用 Simple Icons 的 SiNeteasecloudmusic */}
        <a
          href="https://music.163.com/#/user/home?id=3269302830"
          title="Netease Cloud Music"
          target="_blank"
          rel="noopener noreferrer"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            textDecoration: "none",
            fontWeight: 500,
            padding: "12px 12px",
            borderRadius: 40,
            color: "#C20C0C",
          }}
        >
          <SiNeteasecloudmusic size={icon_size} />
        </a>
        {/* Firefox Add-ons */}
        <a
          href="https://addons.mozilla.org/firefox/user/19971628/"
          title="Firefox"
          target="_blank"
          rel="noopener noreferrer"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            textDecoration: "none",
            fontWeight: 500,
            padding: "12px 12px",
            borderRadius: 40,
            color: "#FF7139",
          }}
        >
          <FaFirefox size={icon_size} />
        </a>
        {/* GreasyFork */}
        <a
          href="https://greasyfork.org/users/1617386/"
          title="GreasyFork"
          target="_blank"
          rel="noopener noreferrer"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            textDecoration: "none",
            fontWeight: 500,
            padding: "12px 12px",
            borderRadius: 40,
            color: "#670000",
          }}
        >
          <img
            src="https://greasyfork.org/vite/assets/blacklogo16-DftkYuVe.png"
            alt="Greasy Fork"
            width={icon_size}
            height={icon_size}
            style={{ display: "block", flexShrink: 0 }}
          />
        </a>
        {/* Bangumi */}
        <a
          href="https://bgm.tv/user/1203969"
          title="Bangumi"
          target="_blank"
          rel="noopener noreferrer"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            textDecoration: "none",
            fontWeight: 500,
            padding: "12px 12px",
            borderRadius: 40,
            color: "#F091C9",
          }}
        >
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
        </a>
        {/* Steam - 保持不变，使用 Font Awesome */}
        <a
          href="https://steamcommunity.com/profiles/76561199677607305/"
          title="Steam"
          target="_blank"
          rel="noopener noreferrer"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            textDecoration: "none",
            fontWeight: 500,
            padding: "12px 12px",
            borderRadius: 40,
            color: "#1b2838",
          }}
        >
          <FaSteam size={icon_size} />
        </a>

        {/* works gallery */}
        <a
          href="https://worksgallery.pages.dev/"
          title="My Works Gallery"
          target="_blank"
          rel="noopener noreferrer"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            textDecoration: "none",
            fontWeight: 500,
            padding: "12px 12px",
            borderRadius: 40,
            color: "#2d6a4f",
          }}
        >
          <HiSquares2X2 size={icon_size} />
        </a>
        {/* Gitee - 使用 Simple Icons 的 SiGitee */}
        <a
          href="https://gitee.com/Pfolg"
          title="Gitee"
          target="_blank"
          rel="noopener noreferrer"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            textDecoration: "none",
            fontWeight: 500,
            padding: "12px 12px",
            borderRadius: 40,
            color: "#c71d23",
          }}
        >
          <SiGitee size={icon_size} />
        </a>
      </div>
    </div>
  );
}
