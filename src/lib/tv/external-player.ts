type Bridge = {
  open: (url: string) => string;
  playIjk?: (url: string, title: string) => void;
  keep?: (title: string) => void;
  stopIjk?: () => void;
};

function bridge() {
  return (window as unknown as { Davydov?: Bridge }).Davydov;
}

export function hasIjkPlayer() {
  return typeof window !== "undefined" && typeof bridge()?.playIjk === "function";
}

export function openSystemPlayer(url: string) {
  const native = bridge();
  if (native?.open) return native.open(url) !== "fail";
  const opened = window.open(url, "_blank", "noopener");
  return opened != null;
}

export function syncNativePlayback(player: "builtin" | "ijk" | "system", url: string | undefined, title: string) {
  const native = bridge();
  if (!native?.playIjk) return;
  if (player === "ijk" && url) {
    native.playIjk(url, title);
    return;
  }
  if (player === "builtin" && url) {
    native.stopIjk?.();
    native.keep?.(title);
    return;
  }
  native.stopIjk?.();
}

