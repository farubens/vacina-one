const source = new URLSearchParams(location.search).get('utm_source')?.toLowerCase();
const greeting = { google: 'Olá!', meta: 'Oi!', facebook: 'Oi!', instagram: 'Oi!' }[source] || 'Olá, tudo bem?';

document.querySelectorAll('[data-wa]').forEach((link, index) => {
  const url = new URL(link.href);
  url.searchParams.set('text', url.searchParams.get('text').replace(/^Olá!/, greeting));
  link.href = url.href;

  // Keep vaccine names, message text and campaign parameters out of analytics.
  link.addEventListener('click', () => {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({
      event: 'whatsapp_click',
      button_id: 'contact_' + (index + 1),
      frente: document.querySelector('.chips') ? 'geral' : 'especifica',
      page_path: '/atendimento'
    });
  });
});
