// Pure planning for bump and sync (ADR 0005): every function takes plain data and
// returns plain data. Git, the Claude Code CLI and files live in the callers, so
// this module imports nothing (enforced by the plan-is-pure rule in dependency-cruiser).

/** The global kit: the one plugin a machine installs explicitly (ADR 0004). */
export const GLOBAL_KIT = "home";

/** Clone URL of a remote marketplace source, or null for a source inside this repo. */
function sourceUrl(source) {
  if (typeof source === "string") return null;
  if (source.source === "github") return `https://github.com/${source.repo}.git`;
  return source.url ?? null;
}

/** Pins of the external plugins: `{ name, url, ref, sha }` for every remote entry. */
export function pinsOf(marketplace) {
  return marketplace.plugins
    .filter((entry) => sourceUrl(entry.source) !== null)
    .map(({ name, source }) => ({
      name,
      url: sourceUrl(source),
      ref: source.ref,
      sha: source.sha,
    }));
}

/**
 * Bump plan: the pins whose tracked ref now points elsewhere upstream.
 * `upstream` maps a plugin name to the commit its ref points to; a missing name
 * means the ref was not found and is reported, never written.
 */
export function planBump(pins, upstream) {
  return pins.flatMap((pin) => {
    const sha = upstream[pin.name];
    if (sha === undefined) return [{ action: "missing-ref", name: pin.name, ref: pin.ref }];
    if (sha === pin.sha) return [];
    return [{ action: "bump", name: pin.name, ref: pin.ref, from: pin.sha, to: sha }];
  });
}

/** Marketplace with the planned bumps written into the pins; the input is not modified. */
export function applyBump(marketplace, plan) {
  const to = new Map(plan.filter((step) => step.action === "bump").map((s) => [s.name, s.to]));
  return {
    ...marketplace,
    plugins: marketplace.plugins.map((entry) =>
      to.has(entry.name)
        ? { ...entry, source: { ...entry.source, sha: to.get(entry.name) } }
        : entry,
    ),
  };
}

/** Names reachable from the global kit through `dependencies` (kits list plugins and kits). */
export function reachableFrom(root, dependencies) {
  const seen = new Set();
  const queue = [root];
  while (queue.length > 0) {
    const name = queue.shift();
    if (seen.has(name)) continue;
    seen.add(name);
    queue.push(...(dependencies[name] ?? []));
  }
  return seen;
}

/**
 * Sync plan: what brings the machine to the state in the repo. Never touches pins.
 *
 * - `pins`: from pinsOf; `dependencies`: plugin name -> names it depends on (kits);
 * - `installed`: plugin name -> installed commit (null when unknown), only plugins
 *   of this marketplace.
 *
 * Steps, in the order they must run: install the global kit when missing (that
 * pulls in all its dependencies); reinstall an external plugin whose installed
 * commit differs from its pin (uninstall + install: `claude plugin update` skips a
 * changed commit at an unchanged version, ADR 0002); install a plugin that a kit
 * gained since the last install; uninstall a plugin no kit lists any more.
 * Own plugins are read in place from the repo (ADR 0001) and never need a reinstall.
 */
export function planSync({ pins, dependencies, installed }) {
  if (!(GLOBAL_KIT in installed)) return [{ action: "install", name: GLOBAL_KIT }];
  const wanted = reachableFrom(GLOBAL_KIT, dependencies);
  const pinned = new Map(pins.map((pin) => [pin.name, pin.sha]));
  const steps = [];
  for (const name of wanted) {
    if (!(name in installed)) steps.push({ action: "install", name });
    else if (pinned.has(name) && installed[name] !== pinned.get(name)) {
      steps.push({ action: "reinstall", name, from: installed[name], to: pinned.get(name) });
    }
  }
  for (const name of Object.keys(installed)) {
    if (!wanted.has(name)) steps.push({ action: "uninstall", name });
  }
  return steps;
}
