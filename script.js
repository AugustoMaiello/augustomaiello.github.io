
const toggle=document.querySelector('.menu-toggle');
const nav=document.querySelector('.nav');
// V18: switch the sticky header to a translucent glass surface after scrolling.
const header=document.querySelector('.header');
const updateHeaderGlass=()=>header?.classList.toggle('is-scrolled',window.scrollY>12);
window.addEventListener('scroll',updateHeaderGlass,{passive:true});
updateHeaderGlass();
toggle.addEventListener('click',()=>{
  const open=nav.classList.toggle('open');
  toggle.setAttribute('aria-expanded',String(open));
  toggle.textContent=open?'×':'☰';
});
nav.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{
  nav.classList.remove('open');
  toggle.setAttribute('aria-expanded','false');
  toggle.textContent='☰';
}));

// Scroll reveal animations; content remains visible when reduced motion is preferred.
const revealTargets = document.querySelectorAll('.intro,.section-heading,.project,.contact,footer');
revealTargets.forEach(el=>el.classList.add('reveal'));
if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const observer = new IntersectionObserver(entries=>{
    entries.forEach(entry=>{
      if(entry.isIntersecting){
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  },{threshold:0.08});
  revealTargets.forEach(el=>observer.observe(el));
} else {
  revealTargets.forEach(el=>el.classList.add('is-visible'));
}

// V9: poster remains visible at rest; hover plays video; leaving restores poster.
document.querySelectorAll('[data-video-card]').forEach(card => {
  const video = card.querySelector('.hover-video') || card.querySelector('video');
  const backdropVideo = card.querySelector('.hover-video-backdrop');
  const thumb = card.querySelector('.video-thumb');
  if (!video || !thumb) return;
  video.controls = false;
  video.removeAttribute('controls');
  video.removeAttribute('muted');
  video.muted = false;
  video.defaultMuted = false;
  video.volume = 1;
  video.playsInline = true;
  if (backdropVideo) {
    backdropVideo.muted = true;
    backdropVideo.defaultMuted = true;
    backdropVideo.volume = 0;
    backdropVideo.playsInline = true;
  }

  const playOnHover = () => {
    card.classList.add('is-playing');
    video.currentTime = 0;
    if (backdropVideo) {
      backdropVideo.currentTime = 0;
      const backgroundPlay = backdropVideo.play();
      if (backgroundPlay && backgroundPlay.catch) backgroundPlay.catch(() => {});
    }
    const p = video.play();
    if (p && p.catch) p.catch(() => {
      // If audible autoplay is blocked, the poster remains visible until click.
      video.pause();
      if (backdropVideo) backdropVideo.pause();
      card.classList.remove('is-playing');
    });
  };
  const restorePoster = () => {
    video.pause();
    try { video.currentTime = 0; } catch (_) {}
    if (backdropVideo) {
      backdropVideo.pause();
      try { backdropVideo.currentTime = 0; } catch (_) {}
    }
    card.classList.remove('is-playing');
  };
  card.addEventListener('mouseenter', playOnHover);
  card.addEventListener('mouseleave', restorePoster);
  card.addEventListener('focusin', playOnHover);
  card.addEventListener('focusout', restorePoster);
});

// Click opens a separate full-screen player with native pause, volume and timeline controls.
(() => {
  const modal = document.getElementById('videoLightbox');
  const player = document.getElementById('fullVideoPlayer');
  const backdrop = document.getElementById('videoLightboxBackdrop');
  const close = modal?.querySelector('.video-lightbox-close');
  if (!modal || !player || !close) return;
  let activeCard = null;

  const resetBackdrop = () => {
    modal.classList.remove('une-portrait-fill');
    if (!backdrop) return;
    backdrop.pause();
    backdrop.removeAttribute('src');
    backdrop.load();
  };

  const openPlayer = async card => {
    const source = card.querySelector('.hover-video source, video source')?.src;
    if (!source) return;
    activeCard = card;
    card.querySelector('.hover-video')?.pause();
    card.querySelector('.hover-video-backdrop')?.pause();
    card.classList.remove('is-playing');
    resetBackdrop();
    player.src = source;
    player.controls = true;
    player.muted = false;
    player.volume = 1;
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    try { await player.play(); } catch (_) { /* Controls remain available for manual play. */ }
  };
  const closePlayer = () => {
    player.pause();
    player.removeAttribute('src');
    player.load();
    resetBackdrop();
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    activeCard = null;
  };

  document.querySelectorAll('[data-video-card]').forEach(card => {
    card.addEventListener('click', event => {
      event.preventDefault();
      event.stopPropagation();
      openPlayer(card);
    });
    card.tabIndex = 0;
    card.setAttribute('role', 'button');
    card.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        openPlayer(card);
      }
    });
  });
  close.addEventListener('click', closePlayer);
  modal.addEventListener('click', event => {
    if (event.target === modal) closePlayer();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && modal.classList.contains('open')) closePlayer();
  });
})();

// V10: restore click-to-expand behavior for every project gallery image.
(() => {
  const modal = document.getElementById('mediaLightbox');
  if (!modal) return;
  const image = modal.querySelector('#lightboxImage');
  const counter = modal.querySelector('#lightboxCounter');
  const close = modal.querySelector('.lightbox-close');
  const prev = modal.querySelector('.lightbox-prev');
  const next = modal.querySelector('.lightbox-next');
  if (!image || !counter || !close || !prev || !next) return;

  let currentImages = [];
  let currentIndex = 0;
  let previousFocus = null;

  const render = () => {
    const item = currentImages[currentIndex];
    if (!item) return;
    image.src = item.currentSrc || item.src;
    image.alt = item.alt || '';
    counter.textContent = `${currentIndex + 1} / ${currentImages.length}`;
    prev.hidden = next.hidden = currentImages.length < 2;
  };
  const open = (item, group) => {
    currentImages = group;
    currentIndex = group.indexOf(item);
    previousFocus = document.activeElement;
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    render();
    close.focus();
  };
  const shut = () => {
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    image.removeAttribute('src');
    if (previousFocus && previousFocus.focus) previousFocus.focus();
  };
  const move = direction => {
    if (!currentImages.length) return;
    currentIndex = (currentIndex + direction + currentImages.length) % currentImages.length;
    render();
  };

  document.querySelectorAll('.project .gallery').forEach(gallery => {
    const images = [...gallery.querySelectorAll('img:not(.video-thumb)')];
    images.forEach(item => {
      item.style.cursor = 'zoom-in';
      item.tabIndex = 0;
      item.addEventListener('click', () => open(item, images));
      item.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          open(item, images);
        }
      });
    });
  });
  close.addEventListener('click', shut);
  prev.addEventListener('click', () => move(-1));
  next.addEventListener('click', () => move(1));
  modal.addEventListener('click', event => { if (event.target === modal) shut(); });
  document.addEventListener('keydown', event => {
    if (!modal.classList.contains('open')) return;
    if (event.key === 'Escape') shut();
    if (event.key === 'ArrowLeft') move(-1);
    if (event.key === 'ArrowRight') move(1);
  });
})();

// V10: clicking the PHASE feature video opens the full-screen video player.
// The inline video remains autoplaying and looping when the modal is closed.
(() => {
  const phase = document.querySelector('.phase-feature-video');
  const modal = document.getElementById('videoLightbox');
  const player = document.getElementById('fullVideoPlayer');
  const close = modal?.querySelector('.video-lightbox-close');
  const backdrop = document.getElementById('videoLightboxBackdrop');
  if (!phase || !modal || !player || !close) return;

  const clearUneBackdrop = () => {
    modal.classList.remove('une-portrait-fill');
    if (backdrop) {
      backdrop.pause();
      backdrop.removeAttribute('src');
      backdrop.load();
    }
  };
  const open = async () => {
    const source = phase.querySelector('source')?.src;
    if (!source) return;
    clearUneBackdrop();
    phase.pause();
    player.src = source;
    player.controls = true;
    player.muted = false;
    player.volume = 1;
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    try { await player.play(); } catch (_) {}
  };
  const shut = () => {
    player.pause();
    player.removeAttribute('src');
    player.load();
    clearUneBackdrop();
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    phase.play().catch(() => {});
  };
  phase.addEventListener('click', open);
  close.addEventListener('click', shut);
  modal.addEventListener('click', event => { if (event.target === modal) shut(); });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && modal.classList.contains('open')) shut();
  });
})();


// V16: site-wide Portuguese (Brazil) / English language selector.
(() => {
  const translations = {"en":{"description":"Augusto Maiello — Graphic Designer. Branding, design and visual identity.","brand.home":"Augusto Maiello home","language.label":"Select language","menu.open":"Open menu","menu.close":"Close menu","nav.home":"Home","nav.projects":"Projects","nav.about":"About me","nav.contact":"Contact","hero.eyebrow":"Independent Graphic Designer","hero.sub":"Branding <i>•</i> Design <i>•</i> Identity","hero.link":"Explore selected work <span>↘</span>","hero.index":"PORTFOLIO — 2024 / 2026","hero.portrait":"Portrait of Augusto Maiello","about.kicker":"01 / ABOUT","about.heading":"Designing visual<br>stories with <em>purpose.</em>","about.description":"Graphic Designer specialized in visual identity and creative branding. With extensive agency and corporate experience, I am committed to turning visions into standout brands through strategic and innovative design.","about.link":"Get in touch <span>↗</span>","projects.kicker":"02 / SELECTED WORK","projects.heading":"Projects<span> (08)</span>","project.brandCategory":"01 — BRAND IDENTITY","project.concept":"CONCEPTUAL PROJECT","project.brandCategory04":"04 — BRAND IDENTITY","project.concept04":"CONCEPTUAL PROJECT","nexus.category":"02 — BRAND IDENTITY","ripped.category":"03 — BRAND IDENTITY","phase.subtitle":"Functional Fuel","phase.description":"PHASE is a self-initiated brand concept for a functional beverage tailored to specific mental states. The brand features four distinct lines: Focus, Flow, Social, and Reset. The visual identity pairs modern typography with fluid, vibrant gradients that translate shifting cognitive moods.","nexus.subtitle":"Architecture for the Future","nexus.description":"This project explores the synergy between biophilic design and high-tech architecture. The visual identity represents a future where sustainable nature and advanced technology coexist.","ripped.subtitle":"Clothing — Style without Rules","ripped.description":"Inspired by the raw energy and rebellious spirit of the British Punk movement, RIPPED is an alternative streetwear brand. Its visual identity uses high-contrast palettes, distressed textures, and a DIY aesthetic.","sky.subtitle":"Travel Agency & Adventure Guide","sky.description":"SkyJourney is a branding project for a travel agency specializing in unique experiences and off-the-beaten-path destinations. Inspired by the pursuit of discovery, the identity is built around the idea of a blank canvas and a new story waiting to be written.","une.static.category":"05 — SOCIAL MEDIA","une.static.subtitle":"Static Campaigns & Digital Content","une.static.description":"A selection of static digital campaigns for UNE Internet, combining promotional communication, brand awareness, and playful 3D visuals.","une.video.category":"06 — MOTION DESIGN","video.content":"VIDEO CONTENT","une.video.description":"Motion and social video content for UNE Internet. Four original video files supplied for this project.","poullyne.category":"07 — VIDEO EDITING","poullyne.type":"FASHION & LIFESTYLE","poullyne.description":"Short-form fashion and lifestyle video work for publicist Poullyne Storolli and her clients.","logos.category":"08 — LOGO DESIGN","logos.type":"IDENTITY SHOWCASE","logos.subtitle":"Identity Showcase","logos.description":"A collection of logos developed for diverse industries. Haus and Decifrando were designed for specific market needs: a real estate firm and an online educational platform for parents of neurodivergent children.","contact.kicker":"03 / CONTACT","contact.prompt":"Have a project in mind?","contact.heading":"Let's create<br><em>something</em> meaningful.","contact.behance":"Behance ↗","contact.top":"Back to top ↑","footer.specialties":"Branding · Design · Identity","footer.tagline":"Made with intention.","modal.close":"Close","modal.previous":"Previous image","modal.next":"Next image","modal.closeVideo":"Close video","phase.alt1":"PHASE product range and visual identity","phase.alt2":"PHASE packaging system","phase.alt3":"PHASE brand color and visual explorations","nexus.alt1":"NEXUS business card","nexus.alt2":"NEXUS brand application mockup","nexus.alt3":"NEXUS visual identity presentation","nexus.alt4":"NEXUS visual identity system","nexus.alt5":"NEXUS billboard visual identity","ripped.alt1":"RIPPED campaign artwork 1","ripped.alt2":"RIPPED campaign artwork 2","ripped.alt3":"RIPPED campaign artwork 3","ripped.alt4":"RIPPED social media mockup","sky.alt1":"SkyJourney landing page and website concept","sky.alt2":"SkyJourney visual identity and travel campaign","sky.alt3":"SkyJourney travel brand applications","une.static.alt1":"UNE Internet — Meta Ads 01","une.static.alt2":"UNE Internet — Meta Ads 333","une.static.alt3":"UNE Internet — Meta Ads 916 V2","une.static.alt4":"UNE Internet — Meta Ads 916","une.static.alt5":"UNE Internet — Meta Ads grgh","une.static.alt6":"UNE Internet — Meta Ads reels","une.static.alt7":"UNE Internet — Meta Ads story","une.video.thumb1":"UNE Internet — Video 1 thumbnail","une.video.thumb2":"UNE Internet — Video 2 thumbnail","une.video.thumb3":"UNE Internet — Video 3 thumbnail","une.video.thumb4":"UNE Internet — Video 4 thumbnail","une.video.aria1":"UNE Internet — Video 1","une.video.aria2":"UNE Internet — Video 2","une.video.aria3":"UNE Internet — Video 3","une.video.aria4":"UNE Internet — Video 4","poullyne.thumb1":"Poullyne Storolli — Video 1 thumbnail","poullyne.thumb2":"Poullyne Storolli — Video 2 thumbnail","poullyne.thumb3":"Poullyne Storolli — Video 3 thumbnail","poullyne.thumb4":"Poullyne Storolli — Video 4 thumbnail","poullyne.thumb5":"Poullyne Storolli — Video 5 thumbnail","poullyne.thumb6":"Poullyne Storolli — Video 6 thumbnail","poullyne.aria1":"Poullyne Storolli — Video 1","poullyne.aria2":"Poullyne Storolli — Video 2","poullyne.aria3":"Poullyne Storolli — Video 3","poullyne.aria4":"Poullyne Storolli — Video 4","poullyne.aria5":"Poullyne Storolli — Video 5","poullyne.aria6":"Poullyne Storolli — Video 6","logos.alt1":"Selected logotypes overview","logos.alt2":"Selected logo identities","logos.alt3":"Haus logo","logos.alt4":"Nexus logo","logos.alt5":"Ripped logo","logos.alt6":"Decifrando logo","une.static.type":"META ADS","video.subtitle":"Video Content","logos.title":"Selected Logotypes"},"pt-BR":{"description":"Augusto Maiello — Designer Gráfico. Branding, design e identidade visual.","brand.home":"Página inicial de Augusto Maiello","language.label":"Selecionar idioma","menu.open":"Abrir menu","menu.close":"Fechar menu","nav.home":"Início","nav.projects":"Projetos","nav.about":"Sobre mim","nav.contact":"Contato","hero.eyebrow":"Designer Gráfico Independente","hero.sub":"Branding <i>•</i> Design <i>•</i> Identidade","hero.link":"Explore meus projetos <span>↘</span>","hero.index":"PORTFÓLIO — 2024 / 2026","hero.portrait":"Retrato de Augusto Maiello","about.kicker":"01 / SOBRE","about.heading":"Criando histórias<br>visuais com <em>propósito.</em>","about.description":"Designer gráfico especializado em identidade visual e branding criativo. Com ampla experiência em agências e empresas, meu trabalho é transformar ideias em marcas de destaque por meio de um design estratégico e inovador.","about.link":"Entre em contato <span>↗</span>","projects.kicker":"02 / TRABALHOS SELECIONADOS","projects.heading":"Projetos<span> (08)</span>","project.brandCategory":"01 — IDENTIDADE DE MARCA","project.concept":"PROJETO CONCEITUAL","project.brandCategory04":"04 — IDENTIDADE DE MARCA","project.concept04":"PROJETO CONCEITUAL","nexus.category":"02 — IDENTIDADE DE MARCA","ripped.category":"03 — IDENTIDADE DE MARCA","phase.subtitle":"Bebida Funcional","phase.description":"PHASE é um conceito de marca autoral para uma bebida funcional desenvolvida para diferentes estados mentais. A marca apresenta quatro linhas distintas: Focus, Flow, Social e Reset. A identidade visual combina tipografia moderna com gradientes fluidos e vibrantes que traduzem diferentes estados cognitivos.","nexus.subtitle":"Arquitetura para o Futuro","nexus.description":"Este projeto explora a sinergia entre o design biofílico e a arquitetura de alta tecnologia. A identidade visual representa um futuro em que a natureza sustentável e a tecnologia avançada coexistem.","ripped.subtitle":"Vestuário — Estilo sem Regras","ripped.description":"Inspirada na energia visceral e no espírito rebelde do movimento punk britânico, RIPPED é uma marca alternativa de streetwear. Sua identidade visual utiliza paletas de alto contraste, texturas desgastadas e uma estética DIY.","sky.subtitle":"Agência de Viagens e Guia de Aventuras","sky.description":"SkyJourney é um projeto de branding para uma agência de viagens especializada em experiências únicas e destinos fora dos roteiros tradicionais. Inspirada pela busca por descobertas, a identidade parte da ideia de uma tela em branco e de uma nova história esperando para ser escrita.","une.static.category":"05 — MÍDIAS SOCIAIS","une.static.subtitle":"Campanhas Estáticas e Conteúdo Digital","une.static.description":"Uma seleção de campanhas digitais estáticas para a UNE Internet, combinando comunicação promocional, fortalecimento da marca e elementos 3D descontraídos.","une.video.category":"06 — MOTION DESIGN","video.content":"CONTEÚDO EM VÍDEO","une.video.description":"Conteúdos em vídeo para redes sociais e motion design da UNE Internet. Quatro vídeos originais fornecidos para este projeto.","poullyne.category":"07 — EDIÇÃO DE VÍDEO","poullyne.type":"MODA E ESTILO DE VIDA","poullyne.description":"Produção de vídeos curtos de moda e estilo de vida para a assessora de imprensa Poullyne Storolli e seus clientes.","logos.category":"08 — DESIGN DE LOGOS","logos.type":"APRESENTAÇÃO DE IDENTIDADES","logos.subtitle":"Apresentação de Identidades","logos.description":"Uma coleção de logotipos desenvolvidos para diferentes segmentos. Haus e Decifrando foram criadas para necessidades específicas: uma imobiliária e uma plataforma educacional online voltada a pais de crianças neurodivergentes.","contact.kicker":"03 / CONTATO","contact.prompt":"Tem um projeto em mente?","contact.heading":"Vamos criar<br><em>algo</em> significativo.","contact.behance":"Behance ↗","contact.top":"Voltar ao topo ↑","footer.specialties":"Branding · Design · Identidade","footer.tagline":"Feito com propósito.","modal.close":"Fechar","modal.previous":"Imagem anterior","modal.next":"Próxima imagem","modal.closeVideo":"Fechar vídeo","phase.alt1":"Linha de produtos e identidade visual da PHASE","phase.alt2":"Sistema de embalagens da PHASE","phase.alt3":"Explorações de cores e identidade visual da PHASE","nexus.alt1":"Cartão de visitas da NEXUS","nexus.alt2":"Mockup de aplicação da marca NEXUS","nexus.alt3":"Apresentação da identidade visual da NEXUS","nexus.alt4":"Sistema de identidade visual da NEXUS","nexus.alt5":"Identidade visual da NEXUS em outdoor","ripped.alt1":"Arte de campanha da RIPPED 1","ripped.alt2":"Arte de campanha da RIPPED 2","ripped.alt3":"Arte de campanha da RIPPED 3","ripped.alt4":"Mockup de redes sociais da RIPPED","sky.alt1":"Landing page e conceito de site da SkyJourney","sky.alt2":"Identidade visual e campanha de viagem da SkyJourney","sky.alt3":"Aplicações da marca de viagens SkyJourney","une.static.alt1":"UNE Internet — Anúncios Meta 01","une.static.alt2":"UNE Internet — Anúncios Meta 333","une.static.alt3":"UNE Internet — Anúncios Meta 916 V2","une.static.alt4":"UNE Internet — Anúncios Meta 916","une.static.alt5":"UNE Internet — Anúncios Meta grgh","une.static.alt6":"UNE Internet — Anúncios Meta reels","une.static.alt7":"UNE Internet — Anúncios Meta story","une.video.thumb1":"UNE Internet — Miniatura do vídeo 1","une.video.thumb2":"UNE Internet — Miniatura do vídeo 2","une.video.thumb3":"UNE Internet — Miniatura do vídeo 3","une.video.thumb4":"UNE Internet — Miniatura do vídeo 4","une.video.aria1":"UNE Internet — Vídeo 1","une.video.aria2":"UNE Internet — Vídeo 2","une.video.aria3":"UNE Internet — Vídeo 3","une.video.aria4":"UNE Internet — Vídeo 4","poullyne.thumb1":"Poullyne Storolli — Miniatura do vídeo 1","poullyne.thumb2":"Poullyne Storolli — Miniatura do vídeo 2","poullyne.thumb3":"Poullyne Storolli — Miniatura do vídeo 3","poullyne.thumb4":"Poullyne Storolli — Miniatura do vídeo 4","poullyne.thumb5":"Poullyne Storolli — Miniatura do vídeo 5","poullyne.thumb6":"Poullyne Storolli — Miniatura do vídeo 6","poullyne.aria1":"Poullyne Storolli — Vídeo 1","poullyne.aria2":"Poullyne Storolli — Vídeo 2","poullyne.aria3":"Poullyne Storolli — Vídeo 3","poullyne.aria4":"Poullyne Storolli — Vídeo 4","poullyne.aria5":"Poullyne Storolli — Vídeo 5","poullyne.aria6":"Poullyne Storolli — Vídeo 6","logos.alt1":"Visão geral dos logotipos selecionados","logos.alt2":"Identidades visuais selecionadas","logos.alt3":"Logotipo Haus","logos.alt4":"Logotipo Nexus","logos.alt5":"Logotipo Ripped","logos.alt6":"Logotipo Decifrando","une.static.type":"ANÚNCIOS META","video.subtitle":"Conteúdo em vídeo","logos.title":"Logotipos selecionados"}};
  const html = document.documentElement;
  const selector = document.querySelector('.language-switcher');
  if (!selector) return;
  const buttons = [...selector.querySelectorAll('[data-language]')];
  const metaDescription = document.querySelector('meta[name="description"]');
  const title = document.querySelector('[data-i18n-title]');
  const nav = document.querySelector('.nav');
  const menuToggle = document.querySelector('.menu-toggle');
  const titleText = {
    en: 'Augusto Maiello — Portfolio',
    'pt-BR': 'Augusto Maiello — Portfólio'
  };

  const applyLanguage = language => {
    const lang = language === 'pt-BR' ? 'pt-BR' : 'en';
    const dictionary = translations[lang];
    html.lang = lang;
    if (title) title.textContent = titleText[lang];
    if (metaDescription) metaDescription.content = dictionary.description;

    document.querySelectorAll('[data-i18n]').forEach(element => {
      const value = dictionary[element.dataset.i18n];
      if (value !== undefined) element.textContent = value;
    });
    document.querySelectorAll('[data-i18n-html]').forEach(element => {
      const value = dictionary[element.dataset.i18nHtml];
      if (value !== undefined) element.innerHTML = value;
    });
    document.querySelectorAll('[data-i18n-alt]').forEach(element => {
      const value = dictionary[element.dataset.i18nAlt];
      if (value !== undefined) element.alt = value;
    });
    document.querySelectorAll('[data-i18n-aria]').forEach(element => {
      const key = element.dataset.i18nAria;
      const value = key === 'menu.open' && nav?.classList.contains('open')
        ? dictionary['menu.close']
        : dictionary[key];
      if (value !== undefined) element.setAttribute('aria-label', value);
    });

    buttons.forEach(button => {
      const active = button.dataset.language === lang;
      button.setAttribute('aria-pressed', String(active));
    });
    if (menuToggle && nav) {
      menuToggle.setAttribute('aria-label', nav.classList.contains('open') ? dictionary['menu.close'] : dictionary['menu.open']);
    }
    try { localStorage.setItem('augustoPortfolioLanguage', lang); } catch (_) {}
  };

  buttons.forEach(button => button.addEventListener('click', () => applyLanguage(button.dataset.language)));
  try {
    const savedLanguage = localStorage.getItem('augustoPortfolioLanguage');
    applyLanguage(savedLanguage === 'pt-BR' ? 'pt-BR' : 'en');
  } catch (_) {
    applyLanguage('en');
  }

  // Keep the mobile menu's accessible label synchronized after opening/closing it.
  if (menuToggle && nav) {
    menuToggle.addEventListener('click', () => {
      const dictionary = translations[html.lang === 'pt-BR' ? 'pt-BR' : 'en'];
      menuToggle.setAttribute('aria-label', nav.classList.contains('open') ? dictionary['menu.close'] : dictionary['menu.open']);
    });
    nav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
      const dictionary = translations[html.lang === 'pt-BR' ? 'pt-BR' : 'en'];
      menuToggle.setAttribute('aria-label', dictionary['menu.open']);
    }));
  }
})();
