// Translated texts for <PushToggle>, from getT().
export function pushLabels(t) {
  const keys = ["explain", "enable", "disable", "on", "test", "failed", "denied", "unsupported", "ios", "cardTitle", "cardText", "later"];
  return Object.fromEntries(keys.map((k) => [k, t(`push.${k}`)]));
}
