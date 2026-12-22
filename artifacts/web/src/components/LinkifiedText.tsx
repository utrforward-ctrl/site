import { useEffect, useRef, useState } from "react";
import { useT } from "@/lib/i18n";
import { requestAudioPlay, useCards } from "@/contexts/CardsContext";

type Part = { type: "text" | "url"; value: string };

const AUDIO_RE = /\.(mp3|ogg|wav|m4a|aac|webm|opus)(\?[^\s]*)?$/i;

function isAudioUrl(url: string): boolean {
  return AUDIO_RE.test(url);
}

function truncateUrl(url: string): string {
  try {
    const u = new URL(url);
    const host = u.host;
    const rest = u.pathname && u.pathname !== "/" ? u.pathname.slice(1) : "";
    if (!rest) return host;
    if (rest.length <= 3) return `${host}/${rest}`;
    return `${host}/${rest.slice(0, 3)}…`;
  } catch {
    const clean = url.replace(/^https?:\/\//, "");
    return clean.length > 20 ? clean.slice(0, 20) + "…" : clean;
  }
}

function splitWithUrls(text: string): Part[] {
  const parts: Part[] = [];
  let lastIndex = 0;
  const regex = /(?:https?:\/\/[^\s]+|\/api\/audio\/[A-Za-z0-9._-]+\.(?:mp3|ogg|wav|m4a|aac|webm|opus))/g;
  let match;
  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push({ type: "text", value: text.slice(lastIndex, match.index) });
    }
    parts.push({ type: "url", value: match[0] });
    lastIndex = regex.lastIndex;
  }
  if (lastIndex < text.length) {
    parts.push({ type: "text", value: text.slice(lastIndex) });
  }
  return parts;
}

export function extractAudioUrls(text: string): string[] {
  return splitWithUrls(text)
    .filter((part): part is Part & { type: "url" } => part.type === "url" && isAudioUrl(part.value))
    .map(part => part.value);
}

export function stripAudioUrls(text: string): string {
  const parts = splitWithUrls(text);
  const audioCount = parts.filter(part => part.type === "url" && isAudioUrl(part.value)).length;
  if (audioCount === 0) return text;

  let visibleText = parts
    .filter(part => part.type !== "url" || !isAudioUrl(part.value))
    .map(part => part.value)
    .join("");

  // Audio URLs are stored after the editable text, separated by one newline.
  // Remove only those technical separators; preserve all user-entered spacing.
  for (let i = 0; i < audioCount && visibleText.endsWith("\n"); i++) {
    visibleText = visibleText.slice(0, -1);
  }
  return visibleText;
}

type ContextMenu = { url: string; x: number; y: number };

export function LinkifiedText({
  text,
  className,
  onDeleteUrl,
}: {
  text: string;
  className?: string;
  onDeleteUrl?: (url: string) => void;
}) {
  const { t } = useT();
  const { plan } = useCards();
  const [playingUrl, setPlayingUrl] = useState<string | null>(null);
  const [limitNotice, setLimitNotice] = useState(false);
  const [contextMenu, setContextMenu] = useState<ContextMenu | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!contextMenu) return;
    const close = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setContextMenu(null);
      }
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [contextMenu]);

  const handlePlay = (e: React.MouseEvent, url: string) => {
    e.stopPropagation();
    if (playingUrl === url) {
      audioRef.current?.pause();
      audioRef.current = null;
      setPlayingUrl(null);
      return;
    }
    const startPlay = () => {
      audioRef.current?.pause();
      const audio = new Audio(url);
      audio.play().catch(() => {});
      audio.onended = () => setPlayingUrl(null);
      audioRef.current = audio;
      setPlayingUrl(url);
    };
    if (plan?.plan === "free") {
      requestAudioPlay(url).then((result) => {
        if (result === "denied") {
          setLimitNotice(true);
          window.setTimeout(() => setLimitNotice(false), 4000);
        } else {
          startPlay();
        }
      });
      return;
    }
    startPlay();
  };

  const handleContextMenu = (e: React.MouseEvent, url: string) => {
    if (!onDeleteUrl) return;
    e.preventDefault();
    e.stopPropagation();
    setContextMenu({ url, x: e.clientX, y: e.clientY });
  };

  const handleDelete = () => {
    if (!contextMenu) return;
    onDeleteUrl?.(contextMenu.url);
    if (playingUrl === contextMenu.url) {
      audioRef.current?.pause();
      audioRef.current = null;
      setPlayingUrl(null);
    }
    setContextMenu(null);
  };

  const parts = splitWithUrls(text);
  return (
    <span className={className}>
      {parts.map((part, i) => {
        if (part.type !== "url") return <span key={i}>{part.value}</span>;

        if (isAudioUrl(part.value)) {
          const playing = playingUrl === part.value;
          return (
            <button
              key={i}
              onClick={e => handlePlay(e, part.value)}
              onContextMenu={e => handleContextMenu(e, part.value)}
              title={part.value}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border transition-colors ${
                playing
                  ? "bg-primary/20 border-primary/40 text-primary"
                  : "bg-primary/10 border-primary/20 text-primary hover:bg-primary/20"
              }`}
              style={{ fontSize: "0.55em", verticalAlign: "middle", lineHeight: 1.6 }}
            >
              {playing ? "⏹" : "▶"} {playing ? t("audio.stop") : t("audio.play")}
            </button>
          );
        }

        return (
          <a
            key={i}
            href={part.value}
            target="_blank"
            rel="noopener noreferrer"
            onClick={e => e.stopPropagation()}
            className="text-blue-500 underline hover:text-blue-400 transition-colors"
            style={{ fontSize: "0.5em" }}
          >
            {truncateUrl(part.value)}
          </a>
        );
      })}

      {limitNotice && (
        <span
          className="inline-flex items-center ml-2 px-2 py-0.5 rounded-full bg-destructive/10 border border-destructive/30 text-destructive"
          style={{ fontSize: "0.55em", verticalAlign: "middle", lineHeight: 1.6 }}
        >
          {t("audio.limit")}
        </span>
      )}

      {contextMenu && (
        <div
          ref={menuRef}
          style={{ position: "fixed", top: contextMenu.y, left: contextMenu.x, zIndex: 9999 }}
          className="bg-popover border border-border rounded-md shadow-lg py-1 min-w-[120px]"
          onContextMenu={e => e.preventDefault()}
        >
          <button
            onClick={handleDelete}
            className="w-full text-left px-3 py-1.5 text-sm text-destructive hover:bg-destructive/10 transition-colors"
          >
            {t("btn.delete")}
          </button>
        </div>
      )}
    </span>
  );
}
