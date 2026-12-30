/** How long "Done" stays up, as the owner asked. */
export const DONE_MS = 1000;

/** A flash of "Done" after something the person did; nothing when the action came back with an error. */
export function done() {
  // a moment's wait, so a redirect to "?error=" has reached the address bar
  setTimeout(() => {
    if (location.search.includes('error=')) return;
    const flash = document.createElement('div');
    flash.className = 'done-flash';
    flash.setAttribute('role', 'status');
    // admin pages stay English
    flash.textContent = document.documentElement.lang === 'vi' && !location.pathname.startsWith('/admin') ? 'Xong' : 'Done';
    document.body.append(flash);
    setTimeout(() => flash.remove(), DONE_MS);
  }, 50);
}
