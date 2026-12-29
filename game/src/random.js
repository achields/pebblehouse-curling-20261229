// A small seeded generator so screenshot scenes and AI noise stay repeatable.

export function createRandom(seed) {
  let state = (seed >>> 0) || 1;
  function next() {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  }
  next.range = (lo, hi) => lo + (hi - lo) * next();
  next.int = (lo, hi) => lo + Math.floor(next() * (hi - lo + 1));
  next.signed = () => next() * 2 - 1;
  return next;
}
