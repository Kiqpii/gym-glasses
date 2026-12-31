// Decides when a sentence of a finished transcript reaches the app: at the
// moment it ends in the video, once, and never one that was over before the
// last jump. Knows nothing about the page, so it can be tested alone.
// lag() is how many seconds later than the voice the text comes.
export function createTimeline(deliver, lag = () => 0) {
  let sentences = [];
  let next = 0;

  return {
    set(list) { sentences = list; next = list.length; },
    /** The video or the app starts again from here. */
    from(seconds) {
      // A sentence that is mostly over counts as missed, like in real life.
      next = sentences.findIndex((s) => (s.start + s.end) / 2 > seconds);
      if (next < 0) next = sentences.length;
    },
    /** Call this often while the video plays. */
    reach(seconds) {
      while (next < sentences.length && sentences[next].end + lag() <= seconds) {
        next += 1;
        deliver(sentences[next - 1]);
      }
    },
    /** The video is over, since `secondsAgo`: a last word can end a moment after the last picture. */
    finish(duration, secondsAgo = Infinity) {
      while (next < sentences.length && sentences[next].start < duration && Math.min(sentences[next].end, duration) + lag() <= duration + secondsAgo) {
        next += 1;
        deliver(sentences[next - 1]);
      }
    },
  };
}
