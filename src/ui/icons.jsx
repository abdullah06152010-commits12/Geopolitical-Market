// Hand-rolled SVG icon set (no dependency). Stroke-based, inherits currentColor.
import React from 'react';

function S({ size = 18, className = '', strokeWidth = 1.75, children }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export const Overview = (p) => (
  <S {...p}><rect x="3" y="3" width="7" height="9" rx="1.5" /><rect x="14" y="3" width="7" height="5" rx="1.5" /><rect x="14" y="12" width="7" height="9" rx="1.5" /><rect x="3" y="16" width="7" height="5" rx="1.5" /></S>
);
export const Events = (p) => (
  <S {...p}><path d="M4 4h12a2 2 0 0 1 2 2v12a2 2 0 0 0 2 2H6a2 2 0 0 1-2-2V4Z" /><path d="M8 8h6M8 12h6M8 16h3" /></S>
);
export const Markets = (p) => (
  <S {...p}><path d="M3 17l5-5 3 3 7-7" /><path d="M14 8h5v5" /></S>
);
export const Risk = (p) => (
  <S {...p}><path d="M12 3l7 3v5c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3Z" /><path d="M12 9v4M12 16.5v.5" /></S>
);
export const Chat = (p) => (
  <S {...p}><path d="M21 12a7 7 0 0 1-7 7H7l-4 3v-9a7 7 0 0 1 7-7h4a7 7 0 0 1 7 6Z" /></S>
);
export const Briefing = (p) => (
  <S {...p}><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z" /><path d="M14 3v5h5M9 13h6M9 17h6" /></S>
);
export const Refresh = (p) => (
  <S {...p}><path d="M21 12a9 9 0 1 1-3-6.7" /><path d="M21 4v5h-5" /></S>
);
export const Sparkles = (p) => (
  <S {...p}><path d="M12 3l1.8 4.7L18.5 9.5 13.8 11.3 12 16l-1.8-4.7L5.5 9.5l4.7-1.8L12 3Z" /><path d="M19 14l.7 1.8L21.5 16.5l-1.8.7L19 19l-.7-1.8L16.5 16.5l1.8-.7L19 14Z" /></S>
);
export const Globe = (p) => (
  <S {...p}><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.5 2.5 2.5 15 0 18M12 3c-2.5 2.5-2.5 15 0 18" /></S>
);
export const Activity = (p) => (
  <S {...p}><path d="M3 12h4l2.5-7 5 14 2.5-7H21" /></S>
);
export const ArrowUp = (p) => (
  <S {...p}><path d="M7 17 17 7M9 7h8v8" /></S>
);
export const ArrowDown = (p) => (
  <S {...p}><path d="M7 7l10 10M17 9v8H9" /></S>
);
export const Send = (p) => (
  <S {...p}><path d="M22 2 11 13M22 2l-7 20-4-9-9-4 20-7Z" /></S>
);
export const External = (p) => (
  <S {...p}><path d="M14 4h6v6M20 4l-8 8M18 13v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h5" /></S>
);
export const Clock = (p) => (
  <S {...p}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></S>
);
export const Alert = (p) => (
  <S {...p}><path d="M12 4 3 19h18L12 4Z" /><path d="M12 10v4M12 17v.5" /></S>
);
export const Pulse = (p) => (
  <S {...p}><circle cx="12" cy="12" r="9" /><path d="M7 12h2l1.5-3 3 6L16 12h1" /></S>
);
