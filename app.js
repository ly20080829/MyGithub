(() => {
  'use strict';

  const DATA = Array.isArray(window.DF_OPERATORS) ? window.DF_OPERATORS : [];
  const OFFICIAL_DOSSIER = 'https://df.qq.com/cp/a20240906fab/index-3dm.html';
  const ROLE_META = {
    assault: { name: '突击', en: 'ASSAULT', icon: 'assets/roles/assault.png' },
    support: { name: '支援', en: 'SUPPORT', icon: 'assets/roles/support.png' },
    engineer: { name: '工程', en: 'ENGINEER', icon: 'assets/roles/engineer.png' },
    recon: { name: '侦察', en: 'RECON', icon: 'assets/roles/recon.png' }
  };

  const grid = document.getElementById('operatorGrid');
  const resultCount = document.getElementById('resultCount');
  const searchInput = document.getElementById('operatorSearch');
  const resetFilter = document.getElementById('resetFilter');
  const emptyState = document.getElementById('emptyState');
  const emptyReset = document.getElementById('emptyReset');
  const filterButtons = Array.from(document.querySelectorAll('[data-filter]'));
  const modal = document.getElementById('operatorModal');
  const modalDialog = modal ? modal.querySelector('.modal-dialog') : null;
  const modalClose = document.getElementById('modalClose');
  const modalImage = document.getElementById('modalImage');
  const modalRole = document.getElementById('modalRole');
  const modalTitle = document.getElementById('modalTitle');
  const modalRealName = document.getElementById('modalRealName');
  const modalRoleIcon = document.getElementById('modalRoleIcon');
  const modalRoleName = document.getElementById('modalRoleName');
  const modalSummary = document.getElementById('modalSummary');
  const modalRoleDesc = document.getElementById('modalRoleDesc');
  const modalOfficial = document.getElementById('modalOfficial');
  const modalSkillList = document.getElementById('modalSkillList');
  const header = document.getElementById('siteHeader');
  const menuToggle = document.getElementById('menuToggle');
  const mobileNav = document.getElementById('mobileNav');
  const progress = document.getElementById('scrollProgress');
  const toTop = document.getElementById('toTop');
  const navLinks = Array.from(document.querySelectorAll('.main-nav [data-spy]'));

  let activeRole = 'all';
  let query = '';
  let lastFocused = null;
  let savedScroll = 0;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const escapeHTML = (value) => String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

  const normalize = (value) => String(value || '').toLowerCase().replace(/\s+/g, '');

  function operatorCard(op, index) {
    const meta = ROLE_META[op.roleKey] || ROLE_META.assault;
    const alt = `${op.name}（${op.realName}）官方干员立绘`;
    return `
      <button class="operator-card" type="button" data-index="${index}" style="--i:${index}" aria-label="查看${escapeHTML(op.name)}的干员档案与技能">
        <span class="card-media">
          <img src="${escapeHTML(op.image)}" alt="${escapeHTML(alt)}" loading="${index < 4 ? 'eager' : 'lazy'}" decoding="async">
          <span class="card-role"><img src="${escapeHTML(meta.icon)}" alt="" width="16" height="16">${escapeHTML(op.role)}</span>
          <span class="card-index">${escapeHTML(op.index)}</span>
          <span class="card-open">OPEN DOSSIER ↗</span>
        </span>
        <span class="card-info">
          <span class="card-id">
            <span class="card-name">${escapeHTML(op.name)}</span>
            <span class="card-real">${escapeHTML(op.realName)}</span>
          </span>
          <span class="card-skills"><b>04</b>SKILLS</span>
        </span>
      </button>`;
  }

  function filteredOperators() {
    const needle = normalize(query);
    return DATA.map((op, index) => ({ op, index })).filter(({ op }) => {
      if (activeRole !== 'all' && op.roleKey !== activeRole) return false;
      if (!needle) return true;
      const haystack = normalize([
        op.name,
        op.realName,
        op.role,
        op.roleEn,
        op.summary,
        ...op.skills.map((skill) => `${skill.name}${skill.kind}${skill.desc}`)
      ].join(' '));
      return haystack.includes(needle);
    });
  }

  function renderOperators() {
    if (!grid) return;
    const results = filteredOperators();
    grid.innerHTML = results.map(({ op, index }) => operatorCard(op, index)).join('');
    emptyState.hidden = results.length !== 0;
    grid.hidden = results.length === 0;

    if (results.length === 0) {
      resultCount.textContent = '没有匹配的干员';
    } else if (activeRole === 'all' && !query.trim()) {
      resultCount.textContent = `显示全部 ${DATA.length} 位干员`;
    } else {
      resultCount.innerHTML = `筛选出 <b>${results.length}</b> 位干员`;
    }

    resetFilter.hidden = activeRole === 'all' && !query.trim();
  }

  function setRole(role) {
    activeRole = role;
    filterButtons.forEach((button) => {
      const isActive = button.dataset.filter === role;
      button.classList.toggle('is-active', isActive);
      button.setAttribute('aria-pressed', String(isActive));
    });
    renderOperators();
  }

  function resetAll() {
    query = '';
    if (searchInput) searchInput.value = '';
    setRole('all');
    if (searchInput) searchInput.focus({ preventScroll: true });
  }

  filterButtons.forEach((button) => {
    button.addEventListener('click', () => setRole(button.dataset.filter || 'all'));
  });

  if (searchInput) {
    searchInput.addEventListener('input', () => {
      query = searchInput.value;
      renderOperators();
    });
    searchInput.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        searchInput.value = '';
        query = '';
        renderOperators();
      }
    });
  }

  if (resetFilter) resetFilter.addEventListener('click', resetAll);
  if (emptyReset) emptyReset.addEventListener('click', resetAll);

  if (grid) {
    grid.addEventListener('click', (event) => {
      const card = event.target.closest('.operator-card');
      if (!card) return;
      openModal(Number(card.dataset.index));
    });
  }

  function kindClass(kind) {
    if (kind === '战术装备') return 'kind-gear';
    if (kind === '干员特长') return 'kind-trait';
    return 'kind-item';
  }

  function openModal(index) {
    const op = DATA[index];
    if (!op || !modal) return;

    lastFocused = document.activeElement;
    savedScroll = window.scrollY;

    modalImage.src = op.image;
    modalImage.alt = `${op.name}（${op.realName}）官方干员立绘`;
    modalRole.textContent = `${op.role} / ${op.roleEn}`;
    modalTitle.textContent = op.name;
    modalRealName.textContent = `[ ${op.realName} ]`;
    modalRoleName.textContent = `${op.role} / ${op.roleEn}`;
    modalRoleIcon.src = (ROLE_META[op.roleKey] || ROLE_META.assault).icon;
    modalSummary.textContent = op.summary;
    modalRoleDesc.textContent = op.roleDesc;
    modalOfficial.href = OFFICIAL_DOSSIER;
    modalSkillList.innerHTML = op.skills.map((skill, i) => `
      <div class="skill-item">
        <div class="skill-icon"><img src="${escapeHTML(skill.icon)}" alt="${escapeHTML(skill.name)}技能图标" width="58" height="58" loading="eager" decoding="async"></div>
        <div class="skill-body">
          <div class="skill-head">
            <h4>${escapeHTML(skill.name)}</h4>
            <span class="skill-kind ${kindClass(skill.kind)}">${escapeHTML(skill.kind)}</span>
          </div>
          <p>${escapeHTML(skill.desc)}</p>
        </div>
      </div>`).join('');

    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');
    if (modalDialog) modalDialog.scrollTop = 0;
    document.querySelectorAll('main, .site-header, .site-footer, .to-top').forEach((el) => {
      el.inert = true;
    });
    window.setTimeout(() => modalClose.focus(), 40);
  }

  function closeModal() {
    if (!modal || !modal.classList.contains('is-open')) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-open');
    document.querySelectorAll('main, .site-header, .site-footer, .to-top').forEach((el) => {
      el.inert = false;
    });
    if (lastFocused && typeof lastFocused.focus === 'function') {
      lastFocused.focus({ preventScroll: true });
    }
    if (Math.abs(window.scrollY - savedScroll) > 2) {
      window.scrollTo({ top: savedScroll, behavior: 'auto' });
    }
  }

  if (modal) {
    modal.addEventListener('click', (event) => {
      if (event.target.closest('[data-close-modal]')) closeModal();
    });

    modal.addEventListener('keydown', (event) => {
      if (event.key !== 'Tab') return;
      const focusable = Array.from(modal.querySelectorAll('button, a[href]'))
        .filter((el) => el.offsetParent !== null && !el.disabled);
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });
  }

  /* Mobile navigation */
  function setMenu(open) {
    if (!menuToggle || !mobileNav) return;
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? '关闭导航菜单' : '打开导航菜单');
    mobileNav.classList.toggle('is-open', open);
    document.body.classList.toggle('menu-open', open);
  }

  if (menuToggle) {
    menuToggle.addEventListener('click', () => {
      setMenu(menuToggle.getAttribute('aria-expanded') !== 'true');
    });
  }

  if (mobileNav) {
    mobileNav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => setMenu(false));
    });
  }

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      if (modal && modal.classList.contains('is-open')) {
        closeModal();
        return;
      }
      if (menuToggle && menuToggle.getAttribute('aria-expanded') === 'true') {
        setMenu(false);
        menuToggle.focus();
      }
    }

    const target = event.target;
    const typing = target instanceof HTMLElement && (
      target.tagName === 'INPUT' ||
      target.tagName === 'TEXTAREA' ||
      target.tagName === 'SELECT' ||
      target.isContentEditable
    );
    if (event.key === '/' && !typing && !document.body.classList.contains('modal-open')) {
      event.preventDefault();
      if (searchInput) searchInput.focus();
    }
  });

  window.addEventListener('resize', () => {
    if (window.innerWidth > 900) setMenu(false);
  });

  /* Scroll UI */
  let ticking = false;

  function updateScrollUI() {
    const y = window.scrollY;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
    if (progress) progress.style.transform = `scaleX(${ratio})`;
    if (header) header.classList.toggle('is-scrolled', y > 24);
    if (toTop) toTop.classList.toggle('is-visible', y > 760);
    ticking = false;
  }

  function onScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(updateScrollUI);
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  updateScrollUI();

  if (toTop) {
    toTop.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    });
  }

  /* Active nav via IntersectionObserver */
  if ('IntersectionObserver' in window) {
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const id = entry.target.id;
        navLinks.forEach((link) => {
          link.classList.toggle('is-active', link.dataset.spy === id);
        });
      });
    }, { rootMargin: '-38% 0px -54% 0px', threshold: 0 });

    ['modes', 'operators', 'roles', 'sources'].forEach((id) => {
      const section = document.getElementById(id);
      if (section) spy.observe(section);
    });
  }

  /* Reveal on scroll */
  const revealItems = Array.from(document.querySelectorAll('.reveal'));
  if ('IntersectionObserver' in window && !reduceMotion) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    revealItems.forEach((item) => revealObserver.observe(item));
  } else {
    revealItems.forEach((item) => item.classList.add('is-visible'));
  }

  renderOperators();
})();
