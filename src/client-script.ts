export const THEME_BOOT_SCRIPT = `(function(){try{var s=localStorage.getItem('theme');var r=document.documentElement;var d=r.getAttribute('data-default-theme')==='light'?'light':'dark';var m=(s==='light'||s==='dark')?s:d;if(m==='light'){r.classList.remove('dark');}else{r.classList.add('dark');}}catch(e){document.documentElement.classList.add('dark');}})();`;

export const PAGE_SCRIPT = `(function(){
  var root = document.documentElement;
  var themeBtn = document.getElementById('theme-toggle');
  function syncThemeBtn() {
    if (!themeBtn) return;
    var isDark = root.classList.contains('dark');
    themeBtn.setAttribute('aria-pressed', isDark ? 'true' : 'false');
    themeBtn.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
  }
  syncThemeBtn();
  if (themeBtn) {
    themeBtn.addEventListener('click', function() {
      var nextDark = !root.classList.contains('dark');
      root.classList.toggle('dark', nextDark);
      try { localStorage.setItem('theme', nextDark ? 'dark' : 'light'); } catch (e) {}
      syncThemeBtn();
    });
  }

  // Search Modal (Cmd+K / Ctrl+K)
  var modal = document.getElementById('search-modal');
  var searchInput = document.getElementById('search-modal-input');
  var resultsEl = document.getElementById('search-results');
  var escBtn = document.getElementById('search-esc-btn');
  var triggers = document.querySelectorAll('[data-open-search]');
  var searchIndex = null;
  var loadingIndex = false;
  var selectedIdx = -1;
  var lastFocus = null;

  function escapeText(str) {
    return String(str).replace(/[&<>"']/g, function(ch) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch];
    });
  }

  function renderResults(query) {
    if (!resultsEl) return;
    if (!searchIndex) {
      resultsEl.innerHTML = '<div class="search-empty">Loading index...</div>';
      return;
    }
    var q = (query || '').trim().toLowerCase();
    var matches = q
      ? searchIndex.filter(function(item) {
          if (item.title.toLowerCase().indexOf(q) !== -1) return true;
          if (item.tags.some(function(t) { return t.toLowerCase().indexOf(q) !== -1; })) return true;
          if (item.tagLabels.some(function(l) { return l.toLowerCase().indexOf(q) !== -1; })) return true;
          return false;
        })
      : searchIndex.slice(0, 8);

    if (!matches.length) {
      resultsEl.innerHTML = '<div class="search-empty">No matching articles found.</div>';
      selectedIdx = -1;
      return;
    }
    var top = matches.slice(0, 12);
    selectedIdx = 0;
    resultsEl.innerHTML = top.map(function(item, i) {
      var tagsStr = item.tags.slice(0, 3).map(function(t) { return '#' + t; }).join(' ');
      return '<a class="search-result-item' + (i === 0 ? ' is-selected' : '') + '" href="/' + encodeURIComponent(item.slug) + '">' +
        '<span class="search-result-title">' + escapeText(item.title) + '</span>' +
        '<span class="search-result-meta">' + escapeText(item.date + ' • ' + item.minutes + ' MIN READ' + (tagsStr ? ' • ' + tagsStr : '')) + '</span>' +
        '</a>';
    }).join('');
  }

  function ensureIndex() {
    if (searchIndex || loadingIndex) return;
    loadingIndex = true;
    fetch('/search-index.json')
      .then(function(res) { return res.json(); })
      .then(function(data) {
        searchIndex = Array.isArray(data && data.posts) ? data.posts : [];
        loadingIndex = false;
        renderResults(searchInput ? searchInput.value : '');
      })
      .catch(function() {
        loadingIndex = false;
        if (resultsEl) resultsEl.innerHTML = '<div class="search-empty">Unable to load search index.</div>';
      });
  }

  function openSearch() {
    if (!modal) return;
    lastFocus = document.activeElement;
    modal.hidden = false;
    ensureIndex();
    renderResults(searchInput ? searchInput.value : '');
    if (searchInput) {
      searchInput.focus();
      searchInput.select();
    }
  }

  function closeSearch() {
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
  }

  for (var i = 0; i < triggers.length; i++) {
    triggers[i].addEventListener('click', openSearch);
  }
  if (escBtn) escBtn.addEventListener('click', closeSearch);
  if (modal) {
    modal.addEventListener('click', function(e) {
      if (e.target === modal) closeSearch();
    });
  }
  if (searchInput) {
    searchInput.addEventListener('input', function() {
      renderResults(searchInput.value);
    });
    searchInput.addEventListener('keydown', function(e) {
      var items = resultsEl ? resultsEl.querySelectorAll('.search-result-item') : [];
      if (!items.length) return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        items[selectedIdx] && items[selectedIdx].classList.remove('is-selected');
        selectedIdx = (selectedIdx + 1) % items.length;
        items[selectedIdx].classList.add('is-selected');
        items[selectedIdx].scrollIntoView({ block: 'nearest' });
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        items[selectedIdx] && items[selectedIdx].classList.remove('is-selected');
        selectedIdx = (selectedIdx - 1 + items.length) % items.length;
        items[selectedIdx].classList.add('is-selected');
        items[selectedIdx].scrollIntoView({ block: 'nearest' });
      } else if (e.key === 'Enter' && selectedIdx >= 0 && items[selectedIdx]) {
        e.preventDefault();
        window.location.href = items[selectedIdx].getAttribute('href');
      }
    });
  }
  document.addEventListener('keydown', function(e) {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (modal && modal.hidden) openSearch(); else closeSearch();
    } else if (e.key === 'Escape' && modal && !modal.hidden) {
      e.preventDefault();
      closeSearch();
    }
  });

  // Tag Directory (/tags) filtering & sorting
  var tagFilter = document.getElementById('tag-filter');
  var tagCloud = document.getElementById('tag-cloud');
  var coreGrid = document.getElementById('core-topics-grid');
  var sortBtns = document.querySelectorAll('[data-tag-sort]');
  if (tagFilter && tagCloud) {
    tagFilter.addEventListener('input', function() {
      var q = tagFilter.value.trim().toLowerCase();
      var pills = tagCloud.querySelectorAll('[data-tag-slug]');
      for (var j = 0; j < pills.length; j++) {
        var el = pills[j];
        var slug = (el.getAttribute('data-tag-slug') || '').toLowerCase();
        var label = (el.getAttribute('data-tag-label') || '').toLowerCase();
        el.style.display = (!q || slug.indexOf(q) !== -1 || label.indexOf(q) !== -1) ? '' : 'none';
      }
      if (coreGrid) {
        var cards = coreGrid.querySelectorAll('[data-tag-slug]');
        for (var k = 0; k < cards.length; k++) {
          var card = cards[k];
          var cslug = (card.getAttribute('data-tag-slug') || '').toLowerCase();
          var clabel = (card.getAttribute('data-tag-label') || '').toLowerCase();
          card.style.display = (!q || cslug.indexOf(q) !== -1 || clabel.indexOf(q) !== -1) ? '' : 'none';
        }
      }
    });
  }
  if (sortBtns.length && tagCloud) {
    for (var s = 0; s < sortBtns.length; s++) {
      sortBtns[s].addEventListener('click', function() {
        var mode = this.getAttribute('data-tag-sort');
        for (var m = 0; m < sortBtns.length; m++) {
          sortBtns[m].classList.toggle('is-active', sortBtns[m] === this);
        }
        var items = Array.prototype.slice.call(tagCloud.children);
        items.sort(function(a, b) {
          if (mode === 'alpha') {
            return (a.getAttribute('data-tag-slug') || '').localeCompare(b.getAttribute('data-tag-slug') || '');
          }
          var diff = Number(b.getAttribute('data-tag-count') || 0) - Number(a.getAttribute('data-tag-count') || 0);
          return diff || (a.getAttribute('data-tag-slug') || '').localeCompare(b.getAttribute('data-tag-slug') || '');
        });
        items.forEach(function(item) { tagCloud.appendChild(item); });
      });
    }
  }

  // Reading Progress Bar
  var progressBar = document.getElementById('reading-progress');
  var progressPct = document.getElementById('reading-progress-pct');
  var progressRailBar = document.getElementById('reading-progress-rail-bar');
  var articleBody = document.getElementById('article-content');
  if (progressBar && articleBody) {
    var ticking = false;
    function updateProgress() {
      ticking = false;
      var scrollTop = window.scrollY || document.documentElement.scrollTop || 0;
      var docHeight = document.documentElement.scrollHeight - window.innerHeight;
      var pct = docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0;
      progressBar.style.width = pct.toFixed(2) + '%';
      if (progressPct) progressPct.textContent = Math.round(pct) + '%';
      if (progressRailBar) progressRailBar.style.width = pct.toFixed(2) + '%';
    }
    window.addEventListener('scroll', function() {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(updateProgress);
      }
    }, { passive: true });
    updateProgress();
  }

  // Desktop Sticky TOC IntersectionObserver
  var tocLinks = document.querySelectorAll('.toc-rail .toc-link');
  if (tocLinks.length && 'IntersectionObserver' in window) {
    var headingMap = new Map();
    var headings = [];
    for (var t = 0; t < tocLinks.length; t++) {
      var id = (tocLinks[t].getAttribute('href') || '').replace(/^#/, '');
      var target = id ? document.getElementById(id) : null;
      if (target) {
        headingMap.set(id, tocLinks[t]);
        headings.push(target);
      }
    }
    function setActiveToc(activeId) {
      tocLinks.forEach(function(link) {
        link.classList.toggle('is-active', link.getAttribute('href') === '#' + activeId);
      });
    }
    if (headings.length) {
      setActiveToc(headings[0].id);
      var observer = new IntersectionObserver(function(entries) {
        var visible = entries.filter(function(entry) { return entry.isIntersecting; });
        if (visible.length) {
          visible.sort(function(a, b) { return a.boundingClientRect.top - b.boundingClientRect.top; });
          setActiveToc(visible[0].target.id);
        }
      }, { rootMargin: '-80px 0px -65% 0px', threshold: 0 });
      headings.forEach(function(h) { observer.observe(h); });
    }
  }

  // Code Block Copy Buttons
  var copyCodeBtns = document.querySelectorAll('.code-copy-btn');
  for (var c = 0; c < copyCodeBtns.length; c++) {
    copyCodeBtns[c].addEventListener('click', function() {
      var btn = this;
      var block = btn.closest('.code-block');
      var codeEl = block ? block.querySelector('pre code') : null;
      if (!codeEl || !navigator.clipboard) return;
      navigator.clipboard.writeText(codeEl.textContent || '').then(function() {
        var orig = btn.textContent;
        btn.textContent = 'Copied';
        setTimeout(function() { btn.textContent = orig; }, 2000);
      }).catch(function() {});
    });
  }

  // Article Copy Link Buttons
  var copyLinkBtns = document.querySelectorAll('[data-copy-link]');
  for (var l = 0; l < copyLinkBtns.length; l++) {
    copyLinkBtns[l].addEventListener('click', function() {
      var btn = this;
      var url = btn.getAttribute('data-copy-link') || window.location.href;
      if (!navigator.clipboard) return;
      navigator.clipboard.writeText(url).then(function() {
        var labelEl = btn.querySelector('[data-copy-label]') || btn;
        var orig = labelEl.textContent;
        labelEl.textContent = 'Copied';
        setTimeout(function() { labelEl.textContent = orig; }, 2000);
      }).catch(function() {});
    });
  }
})();`;
