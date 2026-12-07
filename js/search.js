/**
 * search.js — Instant multi-field search, suggestions, and keyboard shortcuts
 */

window.PageListSearch = (() => {
  function matchesQuery(page, rawQuery) {
    const q = rawQuery.trim().toLowerCase();
    if (!q) return true;

    const terms = q.split(/\s+/).filter(Boolean);
    const haystack = [
      page.name,
      page.url,
      page.shortDescription,
      page.fullDescription,
      page.category,
      page.whyVisit,
      ...(page.features || []),
      ...(page.tags || [])
    ]
      .join(' ')
      .toLowerCase();

    return terms.every((term) => haystack.includes(term));
  }

  function initSearch({ getPages, onQueryChange, onSelectPage }) {
    const input = document.getElementById('searchInput');
    const clearBtn = document.getElementById('clearSearchBtn');
    const suggestionsEl = document.getElementById('searchSuggestions');
    const navSearchBtn = document.getElementById('navSearchBtn');
    const quickChips = document.querySelectorAll('.chip-btn');

    let activeIndex = -1;

    function closeSuggestions() {
      suggestionsEl.hidden = true;
      suggestionsEl.innerHTML = '';
      activeIndex = -1;
    }

    function renderSuggestions(query) {
      const q = query.trim();
      if (!q) {
        closeSuggestions();
        return;
      }

      const matches = getPages().filter((p) => matchesQuery(p, q)).slice(0, 6);
      if (!matches.length) {
        closeSuggestions();
        return;
      }

      suggestionsEl.innerHTML = '';
      matches.forEach((page, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'suggestion-item';
        btn.setAttribute('role', 'option');
        btn.dataset.index = String(idx);
        btn.innerHTML = `
          <span class="suggestion-left">
            <img src="${window.PageListDirectory.escapeHtml(page.logo)}" alt="" class="suggestion-logo" width="26" height="26" />
            <span class="suggestion-name">${window.PageListDirectory.escapeHtml(page.name)}</span>
          </span>
          <span class="suggestion-cat">${window.PageListDirectory.escapeHtml(page.category)}</span>
        `;
        btn.addEventListener('click', () => {
          input.value = page.name;
          clearBtn.hidden = false;
          closeSuggestions();
          onQueryChange(page.name);
          if (onSelectPage) onSelectPage(page);
        });
        suggestionsEl.appendChild(btn);
      });

      suggestionsEl.hidden = false;
      activeIndex = -1;
    }

    function updateClearButton() {
      clearBtn.hidden = input.value.trim().length === 0;
    }

    input.addEventListener('input', () => {
      updateClearButton();
      renderSuggestions(input.value);
      onQueryChange(input.value);
    });

    input.addEventListener('keydown', (e) => {
      const items = suggestionsEl.querySelectorAll('.suggestion-item');
      if (e.key === 'Escape') {
        closeSuggestions();
        return;
      }
      if (e.key === 'ArrowDown' && items.length) {
        e.preventDefault();
        activeIndex = (activeIndex + 1) % items.length;
      } else if (e.key === 'ArrowUp' && items.length) {
        e.preventDefault();
        activeIndex = (activeIndex - 1 + items.length) % items.length;
      } else if (e.key === 'Enter' && activeIndex >= 0 && items[activeIndex]) {
        e.preventDefault();
        items[activeIndex].click();
        return;
      } else if (e.key === 'Enter') {
        closeSuggestions();
        document.getElementById('directory')?.scrollIntoView({ behavior: 'smooth' });
        return;
      } else {
        return;
      }

      items.forEach((el, i) => el.classList.toggle('is-active', i === activeIndex));
    });

    clearBtn.addEventListener('click', () => {
      input.value = '';
      updateClearButton();
      closeSuggestions();
      onQueryChange('');
      input.focus();
    });

    quickChips.forEach((chip) => {
      chip.addEventListener('click', () => {
        const q = chip.dataset.query || '';
        input.value = q;
        updateClearButton();
        closeSuggestions();
        onQueryChange(q);
        document.getElementById('directory')?.scrollIntoView({ behavior: 'smooth' });
      });
    });

    if (navSearchBtn) {
      navSearchBtn.addEventListener('click', () => {
        input.focus({ preventScroll: false });
        input.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    }

    document.addEventListener('click', (e) => {
      if (!e.target.closest('.search-wrapper')) {
        closeSuggestions();
      }
    });

    // Global "/" and Ctrl+K keyboard shortcut to focus search
    document.addEventListener('keydown', (e) => {
      const tag = document.activeElement?.tagName;
      const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
      if ((e.key === '/' && !isTyping) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')) {
        e.preventDefault();
        input.focus();
        input.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    });

    return {
      setQuery(val) {
        input.value = val;
        updateClearButton();
        closeSuggestions();
      }
    };
  }

  return {
    matchesQuery,
    initSearch
  };
})();
