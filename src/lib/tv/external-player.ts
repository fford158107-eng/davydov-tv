type Bridge = { open: (url: string) => string };

export function openSystemPlayer(url: string) {
  const bridge = (window as unknown as { Davydov?: Bridge }).Davydov;
  if (bridge?.open) return bridge.open(url) !== "fail";
  const opened = window.open(url, "_blank", "noopener");
  return opened != null;
}
