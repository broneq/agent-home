// Human-readable output of bump and sync plans.

/** Prints plan steps as aligned lines; an empty plan prints `empty`. */
export function printPlan(steps, empty) {
  if (steps.length === 0) {
    console.log(empty);
    return;
  }
  const short = (sha) => (sha ? sha.slice(0, 12) : "?");
  for (const step of steps) {
    const change = step.from || step.to ? ` ${short(step.from)} -> ${short(step.to)}` : "";
    const ref = step.ref ? ` (${step.ref})` : "";
    console.log(`${step.action.padEnd(11)} ${step.name}${ref}${change}`);
  }
}
