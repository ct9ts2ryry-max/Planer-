/* =========================================================
   ANIMATIONS  –  your playground.
   The app calls these functions at the right moments. Change what
   happens inside them, or add your own. Each gets the element that
   changed. They use the browser's built-in Web Animations API:
     el.animate([ {from styles}, {to styles} ], { duration, easing })
   Speed and easing come from --anim-speed / --anim-easing in theme.css.
   ========================================================= */
window.Anim = (() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const css = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const speed = () => reduce.matches ? 0 : parseFloat(css('--anim-speed')) || 0;
  const ease = () => css('--anim-easing') || 'ease-out';
  const run = (el, frames, extra = {}) => {
    if (!el || !el.animate || !speed()) return Promise.resolve();
    return el.animate(frames, { duration: speed(), easing: ease(), ...extra }).finished.catch(() => {});
  };

  return {
    /* A screen (Day / Month / Notes) appears. dir = 1 forward, -1 back, 0 tab switch */
    viewIn(el, dir = 0) {
      return run(el, [
        { opacity: 0, transform: `translateX(${dir * 24}px) translateY(${dir ? 0 : 10}px)` },
        { opacity: 1, transform: 'none' }
      ]);
    },

    /* A new task was added */
    taskAdded(el) {
      return run(el, [
        { opacity: 0, transform: 'scale(.9) translateY(-8px)' },
        { opacity: 1, transform: 'none' }
      ]);
    },

    /* A task was ticked off: a little pop on the checkmark */
    taskDone(el) {
      const check = el.querySelector('.check');
      return run(check, [
        { transform: 'scale(1)' }, { transform: 'scale(1.35)' }, { transform: 'scale(1)' }
      ]);
    },

    /* A task is about to be removed (the app waits for this to finish) */
    taskRemoved(el) {
      return run(el, [
        { opacity: 1, transform: 'none' },
        { opacity: 0, transform: 'translateX(60px)' }
      ], { easing: 'ease-in' });
    },

    /* A note opens full screen: slides in from the right, like iPhone Notes */
    noteOpen(page) {
      // the gold ornament under the title unfurls after the page arrives
      run(page.querySelector('.note-title-mark'), [{ opacity: 0, transform: 'scaleX(.2)' }, { opacity: 1, transform: 'none' }],
          { duration: speed() * 2, delay: speed() * 0.6, fill: 'backwards', easing: css('--ease-out') });
      return run(page, [{ transform: 'translateX(100%)' }, { transform: 'none' }], { easing: css('--ease-out') });
    },
    /* ...and slides back out when you go back to the list */
    noteClose(page) {
      return run(page, [{ transform: 'none' }, { transform: 'translateX(100%)' }], { easing: 'ease-in' });
    },

    /* All tasks for the day are done 🎉 – make something fun happen here */
    allDone(header) {
      return run(header, [
        { filter: 'brightness(1)' }, { filter: 'brightness(1.4)' }, { filter: 'brightness(1)' }
      ], { duration: speed() * 2 });
    }
  };
})();
