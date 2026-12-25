{
  const root = document.documentElement;
  root.classList.add('js');
  // If a script goes missing on the way, show the page plainly instead of
  // leaving its sections waiting for an entrance that never comes.
  addEventListener('load', () => setTimeout(() => { if (!window.cofyReady) root.classList.remove('js'); }, 300));
}
