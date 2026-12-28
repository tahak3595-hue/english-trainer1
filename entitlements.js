// Monetisation architecture. Today everything is free: no ads, no payments, no accounts.
//
// How it plugs in later:
//  - Content packs: in content/manifest.json add  "pack": "<id>"  to a file entry. Entries without
//    a pack belong to the free "core" pack. The importer loads a pack only if isUnlocked(pack) is true.
//  - Premium / purchases: a future purchase flow calls grantPack('<id>') (or grantPack('premium')),
//    then reloads the content. Nothing in the interface mentions payment until such a flow exists.
//  - Ads: FEATURES.ads stays false. A future ad slot must check it and must never block learning offline.
const KEY = 'et.entitlements';

export const FEATURES = { ads: false };

function granted() {
  try { return new Set(JSON.parse(localStorage.getItem(KEY) || '[]')); } catch { return new Set(); }
}
export const isUnlocked = pack => !pack || pack === 'core' || granted().has(pack);
export const unlockedPacks = () => ['core', ...granted()].sort();
export function grantPack(pack) {
  const g = granted(); g.add(pack);
  try { localStorage.setItem(KEY, JSON.stringify([...g])); } catch { /* storage blocked */ }
}
