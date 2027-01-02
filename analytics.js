// Only the live site loads the counter. Never send contact values or typed input.
(() => {
  if (location.origin !== 'https://hilopio.github.io') return;
  const path = location.pathname.replace(/\/index\.html$/, '/').replace(/\/$/, '') || '/';
  if (!['/', '/cv', '/resume'].includes(path)) return;
  // Use GoatCounter's own opt-out flag, even when its script is unavailable.
  function applyPreference(event) {
    const hash = location.hash;
    if (hash !== '#no-stats' && hash !== '#toggle-goatcounter') return;
    history.replaceState(history.state, '', location.pathname + location.search);
    const ru = document.documentElement.lang === 'ru';
    const notice = document.createElement('output');
    notice.style.cssText = 'position:fixed;top:76px;left:50%;transform:translateX(-50%);background:#fafbfd;color:#172131;padding:10px 16px;border-radius:8px;text-align:center;width:max-content;max-width:90vw;z-index:10';
    try {
      if (hash === '#toggle-goatcounter' && localStorage.getItem('skipgc') === 't') {
        localStorage.removeItem('skipgc');
        if (!event) return false;
        location.reload();
        return true;
      }
      localStorage.setItem('skipgc', 't');
      notice.textContent = ru ? 'Визиты из этого браузера не учитываются' : 'Visits from this browser are excluded';
    } catch {
      notice.textContent = ru ? 'Браузер не разрешил сохранить настройку' : 'Browser storage is disabled';
    }
    document.body.append(notice);
    setTimeout(() => notice.remove(), 8000);
    return true;
  }
  addEventListener('hashchange', applyPreference);
  if (applyPreference()) return;
  try { if (localStorage.getItem('skipgc') === 't') return; } catch { return; }
  window.goatcounter = {path, no_events: true};
  const script = document.createElement('script');
  script.src = 'https://gc.zgo.at/count.js';
  script.dataset.goatcounter = 'https://hilopio.goatcounter.com/count';
  script.async = true;
  const pending = new Set();
  function track(name) {
    if (!window.goatcounter?.count) {
      pending.add(name);
      return;
    }
    window.goatcounter.count({path: name, title: name, event: true});
  }
  script.onload = () => {
    for (const name of pending) track(name);
    pending.clear();
  };
  document.head.append(script);
  for (const id of ['about', 'controls']) {
    const panel = document.getElementById(id);
    const onOpen = () => { if (panel.open) track('open-' + id); };
    new MutationObserver(onOpen).observe(panel, {attributes: true, attributeFilter: ['open']});
    onOpen();
  }
  const projects = document.querySelector('#projects h2');
  const observer = new IntersectionObserver(entries => {
    if (entries.some(entry => entry.isIntersecting)) {
      track('view-projects');
      observer.disconnect();
    }
  });
  observer.observe(projects);
  const contactName = link => link.protocol === 'mailto:' ? 'email' :
    link.hostname === 't.me' ? 'telegram' :
    link.hostname === 'scholar.google.com' ? 'scholar' : 'github';
  document.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (link?.matches('.contact-pair a')) {
      track('click-' + contactName(link));
    } else if (link?.matches('#projects .project-resources a')) {
      const id = link.closest('dialog').id;
      const project = id === 'panomic' ? 'data' : id;
      track('project-' + project + '-' + link.hostname);
    }
  });
  for (const button of document.querySelectorAll('.contact-pair button')) {
    new MutationObserver(() => {
      if (button.classList.contains('copied')) track('copy-' + contactName(button.previousElementSibling));
    }).observe(button, {attributes: true, attributeFilter: ['class']});
  }
})();
