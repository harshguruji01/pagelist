/**
 * directory.js — Data loading, validation, statistics, and card rendering for PageList
 */

window.PageListDirectory = (() => {
  const DAYS_RECENT_WINDOW = 14;

  function isValidExternalUrl(rawUrl) {
    try {
      const parsed = new URL(rawUrl);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch {
      return false;
    }
  }

  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = String(text ?? '');
    return div.innerHTML;
  }

  function isRecentlyAdded(dateAdded, referenceDateStr) {
    if (!dateAdded || !referenceDateStr) return false;
    const added = new Date(dateAdded + 'T00:00:00Z');
    const ref = new Date(referenceDateStr + 'T00:00:00Z');
    if (Number.isNaN(added.getTime()) || Number.isNaN(ref.getTime())) return false;
    const diffDays = (ref.getTime() - added.getTime()) / (1000 * 60 * 60 * 24);
    return diffDays >= 0 && diffDays <= DAYS_RECENT_WINDOW;
  }

  async function loadManifest() {
    const response = await fetch('data/pages.json', { cache: 'no-cache' });
    if (!response.ok) {
      throw new Error(`Failed to load directory data (${response.status})`);
    }
    const manifest = await response.json();
    const seenUrls = new Set();
    const verifiedPages = [];

    for (const item of manifest.pages || []) {
      if (!item.verified || !isValidExternalUrl(item.url)) continue;
      const normalized = item.url.replace(/\/+$/, '').toLowerCase();
      if (seenUrls.has(normalized)) continue;
      seenUrls.add(normalized);
      verifiedPages.push(item);
    }

    return {
      ...manifest,
      pages: verifiedPages
    };
  }

  function computeStats(manifest) {
    const pages = manifest.pages || [];
    const distinctCategories = new Set(pages.map((p) => p.category).filter(Boolean));
    const totalFeatures = pages.reduce((acc, p) => acc + (Array.isArray(p.features) ? p.features.length : 0), 0);

    return {
      totalWebsites: pages.length,
      totalCategories: distinctCategories.size,
      totalFeatures
    };
  }

  function showToast(message) {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = message;
    toast.hidden = false;
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => {
      toast.hidden = true;
    }, 2600);
  }

  async function copyWebsiteUrl(url, buttonEl) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(url);
      } else {
        const temp = document.createElement('textarea');
        temp.value = url;
        temp.style.position = 'fixed';
        temp.style.opacity = '0';
        document.body.appendChild(temp);
        temp.select();
        document.execCommand('copy');
        temp.remove();
      }

      if (buttonEl) {
        const label = buttonEl.querySelector('.copy-label');
        const original = label ? label.textContent : 'Copy Link';
        buttonEl.classList.add('is-copied');
        if (label) label.textContent = 'Copied!';
        setTimeout(() => {
          buttonEl.classList.remove('is-copied');
          if (label) label.textContent = original;
        }, 1800);
      }
      showToast(`Copied ${url}`);
    } catch {
      showToast('Unable to copy link automatically. Please copy from the URL box.');
    }
  }

  async function shareWebsite(page) {
    if (!navigator.share) return;
    try {
      await navigator.share({
        title: `${page.name} — WebGuruJi Ecosystem`,
        text: page.shortDescription,
        url: page.url
      });
    } catch {
      // User cancelled share dialog
    }
  }

  function buildFeaturedCard(page) {
    const card = document.createElement('article');
    card.className = 'featured-card';

    const featuresHtml = (page.features || [])
      .slice(0, 3)
      .map((f) => `<span class="feature-tag">${escapeHtml(f)}</span>`)
      .join('');

    card.innerHTML = `
      <div class="featured-top">
        <div class="site-logo-box">
          <img src="${escapeHtml(page.logo)}" alt="${escapeHtml(page.name)} logo" width="40" height="40" loading="lazy" />
        </div>
        <div>
          <span class="featured-badge">Featured Platform</span>
          <h3 class="card-title">${escapeHtml(page.name)}</h3>
        </div>
      </div>
      <p class="card-short-desc">${escapeHtml(page.shortDescription)}</p>
      <div class="feature-tags">${featuresHtml}</div>
      <div class="native-url-box" title="Official URL">${escapeHtml(page.url)}</div>
      <div class="card-actions">
        <button type="button" class="btn-outline btn-copy" data-copy-url="${escapeHtml(page.url)}">
          <span class="copy-label">Copy Link</span>
        </button>
        <a href="${escapeHtml(page.url)}" target="_blank" rel="noopener noreferrer" class="btn-outline btn-primary btn-visit">
          <span>Explore Website</span>
          <span aria-hidden="true">&nearr;</span>
        </a>
      </div>
    `;

    const copyBtn = card.querySelector('.btn-copy');
    copyBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      copyWebsiteUrl(page.url, copyBtn);
    });

    return card;
  }

  function buildRecommendedCard(page) {
    const item = document.createElement('div');
    item.className = 'recommend-mini-card';
    item.innerHTML = `
      <div class="recommend-mini-left">
        <img src="${escapeHtml(page.logo)}" alt="${escapeHtml(page.name)} logo" width="38" height="38" loading="lazy" />
        <div>
          <h3 class="recommend-mini-title">${escapeHtml(page.name)}</h3>
          <span class="recommend-mini-cat">${escapeHtml(page.category)}</span>
        </div>
      </div>
      <a href="${escapeHtml(page.url)}" target="_blank" rel="noopener noreferrer" class="btn-outline btn-sm" aria-label="Visit ${escapeHtml(page.name)}">
        Open &nearr;
      </a>
    `;
    return item;
  }

  function buildDirectoryCard(page, lastVerified) {
    const card = document.createElement('article');
    card.className = 'site-card';
    card.setAttribute('tabindex', '0');

    const recentBadge = isRecentlyAdded(page.dateAdded, lastVerified)
      ? `<span class="recent-badge">Recently Added</span>`
      : '';

    const featuresHtml = (page.features || [])
      .map((f) => `<span class="feature-tag">${escapeHtml(f)}</span>`)
      .join('');

    const shareButtonHtml = typeof navigator.share === 'function'
      ? `<button type="button" class="btn-outline btn-share" aria-label="Share ${escapeHtml(page.name)}" title="Share link">
           <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
             <circle cx="18" cy="5" r="3"></circle>
             <circle cx="6" cy="12" r="3"></circle>
             <circle cx="18" cy="19" r="3"></circle>
             <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line>
             <line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line>
           </svg>
         </button>`
      : '';

    card.innerHTML = `
      <div class="card-header">
        <div class="site-logo-box">
          <img src="${escapeHtml(page.logo)}" alt="${escapeHtml(page.name)} logo" width="40" height="40" loading="lazy" />
        </div>
        <div class="card-header-meta">
          <h3 class="card-title">${escapeHtml(page.name)}</h3>
          <div class="badge-row">
            <span class="category-badge">${escapeHtml(page.category)}</span>
            ${recentBadge}
          </div>
        </div>
      </div>

      <p class="card-short-desc">${escapeHtml(page.shortDescription)}</p>

      <div class="card-block">
        <span class="card-block-label">What You Can Do</span>
        <p class="card-block-text">${escapeHtml(page.fullDescription)}</p>
      </div>

      <div class="feature-tags">${featuresHtml}</div>

      <div class="card-block">
        <span class="card-block-label">Why Visit This Website?</span>
        <p class="card-block-text">${escapeHtml(page.whyVisit)}</p>
      </div>

      <div class="native-url-box" title="Official Native URL">${escapeHtml(page.url)}</div>

      <div class="card-actions">
        <button type="button" class="btn-outline btn-copy" data-copy-url="${escapeHtml(page.url)}">
          <span class="copy-label">Copy Link</span>
        </button>
        <a href="${escapeHtml(page.url)}" target="_blank" rel="noopener noreferrer" class="btn-outline btn-primary btn-visit">
          <span>Visit Website</span>
          <span aria-hidden="true">&nearr;</span>
        </a>
        ${shareButtonHtml}
      </div>
    `;

    const copyBtn = card.querySelector('.btn-copy');
    copyBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      copyWebsiteUrl(page.url, copyBtn);
    });

    const shareBtn = card.querySelector('.btn-share');
    if (shareBtn) {
      shareBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        shareWebsite(page);
      });
    }

    // Keyboard accessibility: pressing Enter on focused card opens the official URL
    card.addEventListener('keydown', (e) => {
      if (e.target === card && e.key === 'Enter') {
        window.open(page.url, '_blank', 'noopener,noreferrer');
      }
    });

    return card;
  }

  return {
    loadManifest,
    computeStats,
    buildFeaturedCard,
    buildRecommendedCard,
    buildDirectoryCard,
    showToast,
    escapeHtml
  };
})();
