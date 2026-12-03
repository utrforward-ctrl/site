import { useEffect, useRef, useState } from "react";
import { Mic, Square } from "lucide-react";
import { useT } from "@/lib/i18n";

const MAX_SECONDS = 60;

async function uploadBlob(blob: Blob): Promise<string> {
  const ext = blob.type.includes("webm") ? ".webm" : blob.type.includes("ogg") ? ".ogg" : ".webm";
  const file = new File([blob], `recording${ext}`, { type: blob.type });
  const fd = new FormData();
  fd.append("file", file);
  const res = await fetch("/api/audio", { method: "POST", body: fd });
  if (!res.ok) throw new Error("Upload failed");
  const { url } = await res.json() as { url: string };
  return url;
}

type Props = {
  onRecorded: (url: string) => void;
};

export function AudioRecorder({ onRecorded }: Props) {
  const { t } = useT();
  const [state, setState] = useState<"idle" | "recording" | "uploading">("idle");
  const [seconds, setSeconds] = useState(0);
  const mediaRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => () => stopTimer(), []);

  function stopTimer() {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }

  async function startRecording() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : MediaRecorder.isTypeSupported("audio/webm")
          ? "audio/webm"
          : "audio/ogg";
      const mr = new MediaRecorder(stream, { mimeType });
      chunksRef.current = [];
      mr.ondataavailable = e => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      mr.onstop = async () => {
        stream.getTracks().forEach(t => t.stop());
        setState("uploading");
        try {
          const blob = new Blob(chunksRef.current, { type: mr.mimeType });
          const url = await uploadBlob(blob);
          onRecorded(url);
        } catch { /* ignore */ }
        setState("idle");
        setSeconds(0);
      };
      mr.start(250);
      mediaRef.current = mr;
      setState("recording");
      setSeconds(0);
      timerRef.current = setInterval(() => {
        setSeconds(s => {
          if (s + 1 >= MAX_SECONDS) {
            stopRecording();
            return MAX_SECONDS;
          }
          return s + 1;
        });
      }, 1000);
    } catch {
      setState("idle");
    }
  }

  function stopRecording() {
    stopTimer();
    mediaRef.current?.stop();
    mediaRef.current = null;
  }

  const isRecording = state === "recording";
  const isUploading = state === "uploading";

  return (
    <button
      onMouseDown={e => e.preventDefault()}
      onClick={() => isRecording ? stopRecording() : startRecording()}
      disabled={isUploading}
      title={isRecording
        ? `${t("audio.stop_recording")} (${MAX_SECONDS - seconds}s)`
        : t("audio.record")}
      className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all disabled:opacity-40 ${
        isRecording
          ? "bg-red-500/20 border border-red-400/40 text-red-400 animate-pulse"
          : "bg-muted text-foreground hover:opacity-80"
      }`}
    >
      {isUploading ? (
        <div className="w-3.5 h-3.5 border-2 border-muted-foreground/40 border-t-foreground rounded-full animate-spin" />
      ) : isRecording ? (
        <Square size={12} className="fill-red-400" />
      ) : (
        <Mic size={14} />
      )}
    </button>
  );
}
