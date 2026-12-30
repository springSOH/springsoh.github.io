/* Portal-only theme preference. No account or personal data is stored. */
(() => {
  const key = 'soh-portal-appearance-v2';
  const media = window.matchMedia('(prefers-color-scheme: dark)');
  let saved;
  try { saved = localStorage.getItem(key); } catch {}
  let mode = ['light','dark'].includes(saved) ? saved : 'system';
  const apply = () => {
    const dark = mode === 'dark' || (mode === 'system' && media.matches);
    document.documentElement.dataset.portalTheme = dark ? 'dark' : 'light';
    const b = document.getElementById('portal-theme-toggle');
    if (b) {
      b.textContent = dark ? '☀ Light' : '☾ Dark';
      b.setAttribute('aria-label', dark ? 'Switch to light appearance' : 'Switch to dark appearance');
      b.title = b.getAttribute('aria-label');
    }
  };
  const setup = () => {
    const b = document.getElementById('portal-theme-toggle');
    if (b) b.addEventListener('click', () => {
      mode = document.documentElement.dataset.portalTheme === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem(key, mode); } catch {}
      apply();
    });
    apply();
  };
  apply();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setup, {once:true});
  else setup();
  if (media.addEventListener) media.addEventListener('change', () => { if (mode === 'system') apply(); });
  window.addEventListener('storage', event => { if (event.key === key) { mode = ['light','dark'].includes(event.newValue) ? event.newValue : 'system'; apply(); } });
})();
