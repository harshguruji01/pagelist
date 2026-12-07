/**
 * app.js — Main application controller for PageList
 */

document.addEventListener('DOMContentLoaded', async () => {
  const state = {
    manifest: null,
    pages: [],
    categories: [],
    selectedCategory: 'All Websites',
    searchQuery: '',
    sortBy: 'featured'
  };

  const els = {
    loader: document.getElementById('pageLoader'),
    themeToggle: document.getElementById('themeToggle'),
    mobileMenuBtn: document.getElementById('mobileMenuBtn'),
    mobileDrawer: document.getElementById('mobileDrawer'),
    statWebsites: document.getElementById('statWebsites'),
    statCategories: document.getElementById('statCategories'),
    statFeatures: document.getElementById('statFeatures'),
    featuredGrid: document.getElementById('featuredGrid'),
    recommendedGrid: document.getElementById('recommendedGrid'),
    shuffleRecommendBtn: document.getElementById('shuffleRecommendBtn'),
    categoryFilters: document.getElementById('categoryFilters'),
    directoryGrid: document.getElementById('directoryGrid'),
    resultCount: document.getElementById('resultCount'),
    sortSelect: document.getElementById('sortSelect'),
    resetFiltersBtn: document.getElementById('resetFiltersBtn'),
    emptyState: document.getElementById('emptyState'),
    emptyStateText: document.getElementById('emptyStateText'),
    emptyResetBtn: document.getElementById('emptyResetBtn'),
    backToTopBtn: document.getElementById('backToTopBtn'),
    currentYear: document.getElementById('currentYear')
  };

  // 1. Theme Initialization
  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('pagelist-theme', theme);
  }

  const savedTheme = localStorage.getItem('pagelist-theme');
  if (savedTheme === 'light' || savedTheme === 'dark') {
    applyTheme(savedTheme);
  } else if (window.matchMedia('(prefers-color-scheme: light)').matches) {
    applyTheme('light');
  }

  els.themeToggle.addEventListener('click', () => {
    const current = document.documentElement.getAttribute('data-theme') || 'dark';
    applyTheme(current === 'dark' ? 'light' : 'dark');
  });

  // 2. Mobile Drawer Navigation
  els.mobileMenuBtn.addEventListener('click', () => {
    const isOpen = !els.mobileDrawer.hidden;
    els.mobileDrawer.hidden = isOpen;
    els.mobileMenuBtn.setAttribute('aria-expanded', String(!isOpen));
  });

  els.mobileDrawer.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      els.mobileDrawer.hidden = true;
      els.mobileMenuBtn.setAttribute('aria-expanded', 'false');
    });
  });

  // 3. Back to Top Control
  window.addEventListener('scroll', () => {
    els.backToTopBtn.classList.toggle('is-visible', window.scrollY > 420);
  }, { passive: true });

  els.backToTopBtn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  if (els.currentYear) {
    els.currentYear.textContent = String(new Date().getFullYear());
  }

  // 4. Load Directory Manifest
  try {
    state.manifest = await window.PageListDirectory.loadManifest();
    state.pages = state.manifest.pages;
    state.categories = state.manifest.categories || ['All Websites'];
  } catch (err) {
    els.resultCount.textContent = 'Unable to load directory data.';
    els.emptyState.hidden = false;
    els.emptyStateText.textContent = err.message;
    els.loader.classList.add('is-hidden');
    return;
  }

  // 5. Render Dynamic Hero Statistics
  const stats = window.PageListDirectory.computeStats(state.manifest);
  els.statWebsites.textContent = String(stats.totalWebsites);
  els.statCategories.textContent = String(stats.totalCategories);
  els.statFeatures.textContent = String(stats.totalFeatures);

  // 6. Render Featured Websites
  const featuredPages = state.pages.filter((p) => p.featured);
  featuredPages.forEach((page) => {
    els.featuredGrid.appendChild(window.PageListDirectory.buildFeaturedCard(page));
  });

  // 7. Render Recommended Discovery Picks
  function renderRecommended() {
    els.recommendedGrid.innerHTML = '';
    const pool = [...state.pages];
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    pool.slice(0, 3).forEach((page) => {
      els.recommendedGrid.appendChild(window.PageListDirectory.buildRecommendedCard(page));
    });
  }
  renderRecommended();
  els.shuffleRecommendBtn.addEventListener('click', renderRecommended);

  // 8. Render Category Pills with Counts
  function renderCategories() {
    els.categoryFilters.innerHTML = '';
    state.categories.forEach((cat) => {
      const count = cat === 'All Websites'
        ? state.pages.length
        : state.pages.filter((p) => p.category === cat).length;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'category-pill' + (state.selectedCategory === cat ? ' is-active' : '');
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-selected', String(state.selectedCategory === cat));
      btn.innerHTML = `
        <span>${window.PageListDirectory.escapeHtml(cat)}</span>
        <span class="pill-count">${count}</span>
      `;
      btn.addEventListener('click', () => {
        state.selectedCategory = cat;
        renderCategories();
        renderDirectory();
      });
      els.categoryFilters.appendChild(btn);
    });
  }

  // 9. Filter, Sort & Render Directory Grid
  function getFilteredAndSortedPages() {
    let list = state.pages.filter((page) => {
      const catOk = state.selectedCategory === 'All Websites' || page.category === state.selectedCategory;
      const searchOk = window.PageListSearch.matchesQuery(page, state.searchQuery);
      return catOk && searchOk;
    });

    if (state.sortBy === 'az') {
      list.sort((a, b) => a.name.localeCompare(b.name));
    } else if (state.sortBy === 'za') {
      list.sort((a, b) => b.name.localeCompare(a.name));
    } else if (state.sortBy === 'recent') {
      list.sort((a, b) => String(b.dateAdded || '').localeCompare(String(a.dateAdded || '')));
    } else {
      list.sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)) || a.name.localeCompare(b.name));
    }

    return list;
  }

  function renderDirectory() {
    const items = getFilteredAndSortedPages();
    const isFiltered = state.selectedCategory !== 'All Websites' || state.searchQuery.trim() !== '';

    els.resetFiltersBtn.hidden = !isFiltered;
    els.directoryGrid.innerHTML = '';

    if (!items.length) {
      els.emptyState.hidden = false;
      els.resultCount.textContent = '0 websites found';
      els.emptyStateText.textContent = state.searchQuery
        ? `No verified websites matched "${state.searchQuery}". Try another keyword or reset filters.`
        : `No websites are listed under "${state.selectedCategory}".`;
      return;
    }

    els.emptyState.hidden = true;
    els.resultCount.textContent = `Showing ${items.length} of ${state.pages.length} verified websites`;

    const lastVerified = state.manifest.lastVerified;
    items.forEach((page, idx) => {
      const card = window.PageListDirectory.buildDirectoryCard(page, lastVerified);
      card.style.animationDelay = `${Math.min(idx * 35, 280)}ms`;
      els.directoryGrid.appendChild(card);
    });
  }

  const searchController = window.PageListSearch.initSearch({
    getPages: () => state.pages,
    onQueryChange: (q) => {
      state.searchQuery = q;
      renderDirectory();
    },
    onSelectPage: () => {
      document.getElementById('directory')?.scrollIntoView({ behavior: 'smooth' });
    }
  });

  function resetAllFilters() {
    state.selectedCategory = 'All Websites';
    state.searchQuery = '';
    state.sortBy = 'featured';
    els.sortSelect.value = 'featured';
    searchController.setQuery('');
    renderCategories();
    renderDirectory();
  }

  els.sortSelect.addEventListener('change', () => {
    state.sortBy = els.sortSelect.value;
    renderDirectory();
  });

  els.resetFiltersBtn.addEventListener('click', resetAllFilters);
  els.emptyResetBtn.addEventListener('click', resetAllFilters);

  renderCategories();
  renderDirectory();

  // Hide page loader smoothly
  requestAnimationFrame(() => {
    els.loader.classList.add('is-hidden');
  });
});
