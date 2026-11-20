"use client";
import { useState } from "react";
import { CopyButton } from "./CopyButton";
import { btn } from "./ui";

interface Props {
  id: string;
  title: string;
  initial: string;
  shareUrl: string; // tracked link for this channel
  kind: "linkedin" | "x" | "email";
  subject?: string;
}

export function PostCard({ id, title, initial, shareUrl, kind, subject }: Props) {
  const [text, setText] = useState(initial);
  const share =
    kind === "linkedin"
      ? `https://www.linkedin.com/feed/?shareActive=true&text=${encodeURIComponent(text)}`
      : kind === "x"
        ? `https://x.com/intent/post?text=${encodeURIComponent(text)}`
        : `mailto:?subject=${encodeURIComponent(subject ?? "")}&body=${encodeURIComponent(text)}`;
  const shareLabel = kind === "linkedin" ? "Post on LinkedIn" : kind === "x" ? "Post on X" : "Open in email";
  return (
    <div className="rounded-2xl border border-navy/10 bg-white p-5 shadow-sm">
      <div className="mb-2 flex items-center justify-between gap-2">
        <label htmlFor={id} className="font-bold text-navy">
          {title}
        </label>
        {kind === "x" && (
          <span className={`text-xs ${text.length > 280 ? "font-bold text-red-700" : "text-ink-muted"}`}>{text.length}/280</span>
        )}
      </div>
      {subject && (
        <p className="mb-2 text-sm text-ink-muted">
          <span className="font-semibold">Subject:</span> {subject}
        </p>
      )}
      <textarea
        id={id}
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={kind === "x" ? 3 : 7}
        className="w-full resize-y rounded-xl border border-navy/15 bg-navy-50 p-3 text-sm leading-relaxed text-ink focus:border-navy focus:outline-none"
      />
      <div className="mt-3 flex flex-wrap gap-2">
        <CopyButton text={text} label="Copy text" />
        <a href={share} target="_blank" rel="noopener noreferrer" className={btn.navy + " text-sm"}>
          {shareLabel} ↗
        </a>
      </div>
      <p className="mt-2 text-xs text-ink-muted">
        Your tracked link is already in the text: <span className="font-mono">{shareUrl}</span>
      </p>
    </div>
  );
}
