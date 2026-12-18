// Shared by the classic application and the lazy story renderer.
// A finished test has one history entry per category and number, regardless
// of mode, score or attempts. Nothing else is persisted for the book.
(() => {
  "use strict";
  const chapters = [
    { title: "Plecarea", at: 0 },
    { title: "Negoțul", at: 1 },
    { title: "Groapa", at: 5 },
    { title: "Socoteala", at: 10 },
    { title: "Rândul tău", at: 20 },
  ];
  const tests = new Set(window.TIN.CATS.flatMap(c =>
    Array.from({length: c.tests}, (_, i) => `${c.id}:${i + 1}`)
  ));

  function progress(completed) {
    const unlocked = chapters.filter(chapter => completed >= chapter.at).length;
    const latest = chapters[unlocked - 1];
    const next = chapters[unlocked];
    const remaining = next ? next.at - completed : 0;
    const label = `${unlocked} din ${chapters.length} file deschise`;
    let hint = "Ai deschis toate cele 5 file.";
    if (!completed) hint = "Termină primul test ca să deschizi „Negoțul”.";
    else if (next) hint = `Mai ai ${remaining === 1 ? "un test diferit" : remaining + " teste diferite"} până la „${next.title}”.`;
    return { completed, unlocked, latest, next, remaining, label, hint };
  }

  function fromHistory(history) {
    const completed = Object.keys(history || {}).filter(key => tests.has(key) && history[key]).length;
    return progress(completed);
  }

  window.TIN_STORY = { chapters, progress, fromHistory };
})();
