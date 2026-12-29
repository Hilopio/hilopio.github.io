// Only the live site loads the counter. Never send contact values or typed input.
(() => {
  if (location.origin !== 'https://hilopio.github.io') return;
  const path = location.pathname.replace(/\/index\.html$/, '/').replace(/\/$/, '') || '/';
  if (!['/', '/cv', '/resume'].includes(path)) return;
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
    link.hostname === 't.me' ? 'telegram' : 'github';
  document.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (link?.matches('.contact-pair a, footer a[href^="mailto:"]')) {
      track('click-' + contactName(link));
    } else if (link?.matches('#works .refs a')) {
      const project = link.closest('article').querySelector('.art img').getAttribute('src').split('/').pop().split('.')[0];
      track('project-' + project + '-' + link.hostname);
    }
  });
  for (const button of document.querySelectorAll('.contact-pair button')) {
    new MutationObserver(() => {
      if (button.classList.contains('copied')) track('copy-' + contactName(button.previousElementSibling));
    }).observe(button, {attributes: true, attributeFilter: ['class']});
  }
})();
