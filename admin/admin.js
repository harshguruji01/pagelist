/**
 * admin.js — PageList Admin Directory Manager
 */

document.addEventListener('DOMContentLoaded', () => {
  // SHA-256 digest of authorized admin credentials (never stored in plaintext)
  const EXPECTED_USER_HASH = 'b1e968b21e6f55e3a275018af75200a70f45df9506e197f3193e6f1b94f4da50';
  const EXPECTED_PASS_HASH = 'b1e968b21e6f55e3a275018af75200a70f45df9506e197f3193e6f1b94f4da50';
  const SESSION_KEY = 'pagelist_admin_authed';

  const els = {
    loginGate: document.getElementById('loginGate'),
    loginForm: document.getElementById('adminLoginForm'),
    username: document.getElementById('adminUsername'),
    password: document.getElementById('adminPassword'),
    loginError: document.getElementById('loginError'),
    dashboard: document.getElementById('adminDashboard'),
    logoutBtn: document.getElementById('adminLogoutBtn'),
    totalCount: document.getElementById('adminTotalCount'),
    adminList: document.getElementById('adminList'),
    filterInput: document.getElementById('adminFilterInput'),
    siteForm: document.getElementById('siteForm'),
    formHeading: document.getElementById('formHeading'),
    editIndex: document.getElementById('editIndex'),
    siteName: document.getElementById('siteName'),
    siteUrl: document.getElementById('siteUrl'),
    siteCategory: document.getElementById('siteCategory'),
    siteLogo: document.getElementById('siteLogo'),
    siteShortDesc: document.getElementById('siteShortDesc'),
    siteFullDesc: document.getElementById('siteFullDesc'),
    siteFeatures: document.getElementById('siteFeatures'),
    siteWhyVisit: document.getElementById('siteWhyVisit'),
    siteTags: document.getElementById('siteTags'),
    siteFeatured: document.getElementById('siteFeatured'),
    siteVerified: document.getElementById('siteVerified'),
    saveSiteBtn: document.getElementById('saveSiteBtn'),
    cancelEditBtn: document.getElementById('cancelEditBtn'),
    downloadJsonBtn: document.getElementById('downloadJsonBtn'),
    copyJsonBtn: document.getElementById('copyJsonBtn'),
    pushGithubBtn: document.getElementById('pushGithubBtn'),
    resetDefaultBtn: document.getElementById('resetDefaultBtn'),
    toast: document.getElementById('toast')
  };

  let manifest = null;

  function showToast(msg) {
    els.toast.textContent = msg;
    els.toast.hidden = false;
    clearTimeout(els.toast._t);
    els.toast._t = setTimeout(() => {
      els.toast.hidden = true;
    }, 2800);
  }

  async function sha256Hex(value) {
    const data = new TextEncoder().encode(value);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(hashBuffer))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }

  function unlockDashboard() {
    els.loginGate.hidden = true;
    els.dashboard.hidden = false;
    els.logoutBtn.hidden = false;
    loadManifestFromServer();
  }

  if (sessionStorage.getItem(SESSION_KEY) === '1') {
    unlockDashboard();
  }

  els.loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const uHash = await sha256Hex(els.username.value.trim());
    const pHash = await sha256Hex(els.password.value);
    if (uHash === EXPECTED_USER_HASH && pHash === EXPECTED_PASS_HASH) {
      els.loginError.hidden = true;
      sessionStorage.setItem(SESSION_KEY, '1');
      unlockDashboard();
    } else {
      els.loginError.hidden = false;
    }
  });

  els.logoutBtn.addEventListener('click', () => {
    sessionStorage.removeItem(SESSION_KEY);
    els.dashboard.hidden = true;
    els.logoutBtn.hidden = true;
    els.loginGate.hidden = false;
    els.password.value = '';
  });

  async function loadManifestFromServer() {
    try {
      const res = await fetch('../data/pages.json', { cache: 'no-cache' });
      manifest = await res.json();
      populateCategories();
      renderList();
    } catch (err) {
      showToast('Failed to load data/pages.json: ' + err.message);
    }
  }

  function populateCategories() {
    const cats = (manifest.categories || []).filter((c) => c !== 'All Websites');
    els.siteCategory.innerHTML = cats
      .map((c) => `<option value="${c}">${c}</option>`)
      .join('');
  }

  function renderList() {
    const q = els.filterInput.value.trim().toLowerCase();
    const pages = manifest.pages || [];
    els.totalCount.textContent = `${pages.length} live websites`;
    els.adminList.innerHTML = '';

    pages.forEach((page, idx) => {
      if (q && !(`${page.name} ${page.url} ${page.category}`.toLowerCase().includes(q))) {
        return;
      }
      const row = document.createElement('div');
      row.className = 'admin-item';
      row.innerHTML = `
        <div class="admin-item-info">
          <img src="../${page.logo}" alt="" width="36" height="36" />
          <div>
            <strong>${page.name}</strong>
            <span class="category-badge" style="margin-left:6px;">${page.category}</span>
            ${page.featured ? '<span class="recent-badge" style="margin-left:4px;">Featured</span>' : ''}
            <div class="admin-item-url">${page.url}</div>
          </div>
        </div>
        <div class="admin-item-actions">
          <button type="button" class="btn-outline btn-sm btn-edit">Edit</button>
          <button type="button" class="btn-outline btn-sm btn-del">Delete</button>
        </div>
      `;

      row.querySelector('.btn-edit').addEventListener('click', () => startEdit(idx));
      row.querySelector('.btn-del').addEventListener('click', () => {
        if (!confirm(`Remove "${page.name}" from the directory?`)) return;
        manifest.pages.splice(idx, 1);
        manifest.lastVerified = new Date().toISOString().slice(0, 10);
        renderList();
        showToast(`Removed ${page.name}. Download or Push JSON to publish.`);
      });

      els.adminList.appendChild(row);
    });
  }

  function startEdit(idx) {
    const p = manifest.pages[idx];
    els.editIndex.value = String(idx);
    els.formHeading.textContent = `Edit: ${p.name}`;
    els.saveSiteBtn.textContent = 'Update Website';
    els.cancelEditBtn.hidden = false;

    els.siteName.value = p.name;
    els.siteUrl.value = p.url;
    els.siteCategory.value = p.category;
    els.siteLogo.value = p.logo;
    els.siteShortDesc.value = p.shortDescription;
    els.siteFullDesc.value = p.fullDescription;
    els.siteFeatures.value = (p.features || []).join(', ');
    els.siteWhyVisit.value = p.whyVisit;
    els.siteTags.value = (p.tags || []).join(', ');
    els.siteFeatured.checked = Boolean(p.featured);
    els.siteVerified.checked = Boolean(p.verified);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function resetForm() {
    els.editIndex.value = '-1';
    els.formHeading.textContent = 'Add New Live Website';
    els.saveSiteBtn.textContent = 'Add Website';
    els.cancelEditBtn.hidden = true;
    els.siteForm.reset();
    els.siteLogo.value = 'assets/icons/explore.svg';
    els.siteVerified.checked = true;
  }

  els.cancelEditBtn.addEventListener('click', resetForm);
  els.filterInput.addEventListener('input', renderList);

  els.siteForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const idx = parseInt(els.editIndex.value, 10);
    const name = els.siteName.value.trim();
    const url = els.siteUrl.value.trim();

    const id = idx >= 0
      ? manifest.pages[idx].id
      : name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

    const today = new Date().toISOString().slice(0, 10);
    const entry = {
      id,
      name,
      url,
      logo: els.siteLogo.value.trim() || 'assets/icons/explore.svg',
      category: els.siteCategory.value,
      shortDescription: els.siteShortDesc.value.trim(),
      fullDescription: els.siteFullDesc.value.trim(),
      features: els.siteFeatures.value.split(',').map((s) => s.trim()).filter(Boolean),
      whyVisit: els.siteWhyVisit.value.trim(),
      tags: els.siteTags.value.split(',').map((s) => s.trim()).filter(Boolean),
      featured: els.siteFeatured.checked,
      verified: els.siteVerified.checked,
      dateAdded: idx >= 0 ? (manifest.pages[idx].dateAdded || today) : today
    };

    if (idx >= 0) {
      manifest.pages[idx] = entry;
      showToast(`Updated ${name}. Download or Push JSON to publish.`);
    } else {
      manifest.pages.push(entry);
      showToast(`Added ${name}. Download or Push JSON to publish.`);
    }
    manifest.lastVerified = today;
    resetForm();
    renderList();
  });

  els.downloadJsonBtn.addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(manifest, null, 2) + '\n'], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'pages.json';
    a.click();
    URL.revokeObjectURL(a.href);
    showToast('Downloaded pages.json');
  });

  els.copyJsonBtn.addEventListener('click', async () => {
    await navigator.clipboard.writeText(JSON.stringify(manifest, null, 2));
    showToast('Copied pages.json to clipboard');
  });

  els.pushGithubBtn.addEventListener('click', async () => {
    const token = prompt('Enter a GitHub Personal Access Token (contents:write on harshguruji01/pagelist) to commit data/pages.json directly:');
    if (!token) return;
    try {
      const apiUrl = 'https://api.github.com/repos/harshguruji01/pagelist/contents/data/pages.json';
      const headers = {
        Authorization: `Bearer ${token.trim()}`,
        Accept: 'application/vnd.github+json'
      };
      const current = await fetch(apiUrl, { headers });
      let sha = undefined;
      if (current.ok) {
        const meta = await current.json();
        sha = meta.sha;
      }
      const content = btoa(unescape(encodeURIComponent(JSON.stringify(manifest, null, 2) + '\n')));
      const putRes = await fetch(apiUrl, {
        method: 'PUT',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: 'Update live directory via PageList Admin',
          content,
          sha
        })
      });
      if (!putRes.ok) {
        const err = await putRes.json();
        throw new Error(err.message || putRes.statusText);
      }
      showToast('Committed data/pages.json to GitHub!');
    } catch (err) {
      showToast('GitHub push failed: ' + err.message);
    }
  });

  els.resetDefaultBtn.addEventListener('click', () => {
    loadManifestFromServer();
    showToast('Reloaded from server data/pages.json');
  });
});
