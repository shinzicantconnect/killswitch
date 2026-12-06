"use client";

import React from "react";

export function PixelEmblem() {
  return (
    <div className="relative inline-flex items-center justify-center p-2 pixelated animate-pixel-pulse">
      <svg
        width="72"
        height="72"
        viewBox="0 0 16 16"
        shapeRendering="crispEdges"
        aria-hidden="true"
        className="w-14 h-14 sm:w-16 sm:h-16"
      >
        {/* Outer purple shield/skull silhouette */}
        <rect x="4" y="1" width="8" height="1" fill="#c084fc" />
        <rect x="3" y="2" width="10" height="1" fill="#a855f7" />
        <rect x="2" y="3" width="12" height="6" fill="#a855f7" />
        <rect x="3" y="9" width="10" height="2" fill="#7e22ce" />
        <rect x="4" y="11" width="8" height="3" fill="#581c87" />

        {/* Inner dark obsidian face */}
        <rect x="4" y="3" width="8" height="6" fill="#07070c" />
        <rect x="5" y="9" width="6" height="2" fill="#07070c" />

        {/* Glowing crimson/emerald cyber eyes */}
        <rect x="4" y="5" width="3" height="2" fill="#ef4444" />
        <rect x="9" y="5" width="3" height="2" fill="#ef4444" />
        <rect x="5" y="5" width="1" height="1" fill="#fca5a5" />
        <rect x="10" y="5" width="1" height="1" fill="#fca5a5" />

        {/* Pixel teeth / terminal prompt slit */}
        <rect x="5" y="10" width="1" height="2" fill="#10b981" />
        <rect x="7" y="10" width="2" height="2" fill="#10b981" />
        <rect x="10" y="10" width="1" height="2" fill="#10b981" />

        {/* Top antenna / killswitch nodes */}
        <rect x="7" y="0" width="2" height="1" fill="#10b981" />
        <rect x="1" y="5" width="1" height="2" fill="#c084fc" />
        <rect x="14" y="5" width="1" height="2" fill="#c084fc" />
      </svg>
    </div>
  );
}
