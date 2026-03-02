/* ========================================
   Banking & Insurance Mid-Term — app.js
   ======================================== */

(function () {
    'use strict';

    // ──────────────── CONTENT DATA ────────────────
    // Markdown content embedded from files
    const chapters = [
        {
            id: 'covered-topics',
            title: 'Topics Covered in Class',
            file: 'covered_topics.md',
            isCovered: true
        },
        {
            id: 'banking-system',
            title: 'Banking System',
            file: 'banking_system.md'
        },
        {
            id: 'insurance-industry',
            title: 'Insurance Industry in Bangladesh',
            file: 'insurance_industry_in_bangladesh.md'
        },
        {
            id: 'life-insurance',
            title: 'Life Insurance',
            file: 'life_insurance.md'
        },
        {
            id: 'marine-insurance',
            title: 'Marine Insurance & Mortality Table',
            file: 'marine_insurance.md'
        }
    ];

    // ──────────────── STATE ────────────────
    let currentChapter = null;
    let bookmarks = JSON.parse(localStorage.getItem('bi_bookmarks') || '[]');
    let highlights = JSON.parse(localStorage.getItem('bi_highlights') || '[]');
    let chapterContents = {};
    let tocHeadings = [];

    // ──────────────── DOM REFS ────────────────
    const $ = (sel) => document.querySelector(sel);
    const $$ = (sel) => document.querySelectorAll(sel);

    const topBar = $('#top-bar');
    const sidebar = $('#sidebar');
    const sidebarToggle = $('#sidebar-toggle');
    const sidebarOverlay = $('#sidebar-overlay');
    const chapterList = $('#chapter-list');
    const pageToc = $('#page-toc');
    const pageTocContainer = $('#page-toc-container');
    const articleContent = $('#article-content');
    const welcomeScreen = $('#welcome-screen');
    const searchInput = $('#search-input');
    const searchResults = $('#search-results');
    const themeToggle = $('#theme-toggle');
    const sunIcon = $('#sun-icon');
    const moonIcon = $('#moon-icon');
    const bookmarkBtn = $('#bookmark-btn');
    const bookmarkCount = $('#bookmark-count');
    const bookmarksPanel = $('#bookmarks-panel');
    const bookmarksList = $('#bookmarks-list');
    const closeBookmarks = $('#close-bookmarks');
    const pdfBtn = $('#pdf-btn');
    const readingProgress = $('#reading-progress');
    const contextMenu = $('#context-menu');
    const ctxGoogle = $('#ctx-google');
    const ctxHighlight = $('#ctx-highlight');
    const toast = $('#toast');
    const coveredTopicsBtn = $('#covered-topics-btn');
    const coveredTopicsContent = $('#covered-topics-content');

    // ──────────────── INIT ────────────────
    async function init() {
        setupTheme();
        buildChapterList();
        setupEventListeners();
        updateBookmarkBadge();
        await loadAllChapters();
    }

    // ──────────────── LOAD CONTENT ────────────────
    async function loadAllChapters() {
        for (const ch of chapters) {
            try {
                const res = await fetch(ch.file);
                if (res.ok) {
                    chapterContents[ch.id] = await res.text();
                }
            } catch (e) {
                console.warn(`Could not load ${ch.file}`, e);
            }
        }
        // Parse covered topics into sidebar
        if (chapterContents['covered-topics']) {
            const html = marked.parse(chapterContents['covered-topics']);
            coveredTopicsContent.innerHTML = html;
        }
    }

    function loadChapter(chapterId) {
        const ch = chapters.find(c => c.id === chapterId);
        if (!ch || ch.isCovered) return;

        currentChapter = ch;
        const md = chapterContents[ch.id];
        if (!md) {
            articleContent.innerHTML = '<p style="color:var(--text-muted)">Content not available.</p>';
            return;
        }

        welcomeScreen.classList.add('hidden');
        articleContent.classList.remove('hidden');

        // Parse markdown
        const html = marked.parse(md);
        articleContent.innerHTML = html;

        // Transform in-content TOC lists into beautiful cards
        stylizeTocLists();

        // Add bookmark buttons to headings
        addSectionBookmarkButtons();

        // Restore highlights
        restoreHighlights();

        // Build page TOC
        buildPageToc();

        // Set active chapter in sidebar
        $$('.chapter-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.id === chapterId);
        });

        // Scroll content to top
        window.scrollTo({ top: 0 });

        // Close sidebar on mobile
        if (window.innerWidth <= 900) {
            sidebar.classList.remove('open');
            sidebarOverlay.classList.add('hidden');
            sidebarOverlay.classList.remove('visible');
        }

        // Animate article in
        articleContent.style.animation = 'none';
        articleContent.offsetHeight; // reflow
        articleContent.style.animation = 'fadeInUp .4s ease';
    }

    // ──────────────── BUILD SIDEBAR ────────────────
    function buildChapterList() {
        let num = 1;
        chapters.forEach(ch => {
            if (ch.isCovered) return;
            const li = document.createElement('li');
            const btn = document.createElement('button');
            btn.className = 'chapter-btn';
            btn.dataset.id = ch.id;
            btn.innerHTML = `<span class="chapter-num">${num}</span>${ch.title}`;
            btn.addEventListener('click', () => loadChapter(ch.id));
            li.appendChild(btn);
            chapterList.appendChild(li);
            num++;
        });
    }

    // ──────────────── PAGE TOC ────────────────
    function buildPageToc() {
        pageToc.innerHTML = '';
        tocHeadings = [];
        const headings = articleContent.querySelectorAll('h1, h2, h3');
        headings.forEach((h, i) => {
            const id = 'section-' + i;
            h.id = id;
            tocHeadings.push(h);

            const li = document.createElement('li');
            li.style.animationDelay = `${i * .03}s`;
            const a = document.createElement('a');
            a.className = 'toc-link';
            if (h.tagName === 'H2') a.classList.add('depth-2');
            if (h.tagName === 'H3') a.classList.add('depth-3');
            a.textContent = h.textContent.replace(/🔖/g, '').trim();
            a.addEventListener('click', () => {
                h.scrollIntoView({ behavior: 'smooth', block: 'start' });
            });
            li.appendChild(a);
            pageToc.appendChild(li);
        });
        pageTocContainer.classList.toggle('hidden', headings.length === 0);
    }

    // ──────────────── SECTION BOOKMARKS ────────────────
    function addSectionBookmarkButtons() {
        const headings = articleContent.querySelectorAll('h2, h3');
        headings.forEach(h => {
            const wrapper = document.createElement('div');
            wrapper.className = 'section-header';

            const btn = document.createElement('button');
            btn.className = 'bookmark-section-btn';
            btn.title = 'Bookmark this section';
            btn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>`;

            const bmKey = currentChapter.id + '::' + h.textContent.trim();
            if (bookmarks.find(b => b.key === bmKey)) {
                btn.classList.add('bookmarked');
                btn.querySelector('svg').setAttribute('fill', 'currentColor');
            }

            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                toggleBookmark(bmKey, currentChapter.title, h.textContent.trim(), btn);
            });

            h.parentNode.insertBefore(wrapper, h);
            wrapper.appendChild(h);
            wrapper.appendChild(btn);
        });
    }

    function toggleBookmark(key, chapterTitle, sectionTitle, btn) {
        const idx = bookmarks.findIndex(b => b.key === key);
        if (idx > -1) {
            bookmarks.splice(idx, 1);
            btn.classList.remove('bookmarked');
            btn.querySelector('svg').setAttribute('fill', 'none');
            showToast('Bookmark removed');
        } else {
            bookmarks.push({ key, chapterTitle, sectionTitle, chapterId: currentChapter.id });
            btn.classList.add('bookmarked');
            btn.querySelector('svg').setAttribute('fill', 'currentColor');
            btn.style.animation = 'pulse .35s ease';
            setTimeout(() => btn.style.animation = '', 350);
            showToast('Section bookmarked');
        }
        localStorage.setItem('bi_bookmarks', JSON.stringify(bookmarks));
        updateBookmarkBadge();
        renderBookmarksPanel();
    }

    function updateBookmarkBadge() {
        bookmarkCount.textContent = bookmarks.length;
        bookmarkCount.classList.toggle('hidden', bookmarks.length === 0);
    }

    function renderBookmarksPanel() {
        if (bookmarks.length === 0) {
            bookmarksList.innerHTML = '<p class="empty-state">No bookmarks yet. Click the bookmark icon on any section heading.</p>';
            return;
        }
        bookmarksList.innerHTML = '';
        bookmarks.forEach((bm, i) => {
            const div = document.createElement('div');
            div.className = 'bookmark-item';
            div.innerHTML = `
                <div class="bookmark-item-text">
                    <div class="bookmark-item-chapter">${bm.chapterTitle}</div>
                    <div class="bookmark-item-title">${bm.sectionTitle}</div>
                </div>
                <button class="bookmark-remove" title="Remove">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                </button>
            `;
            div.querySelector('.bookmark-item-text').addEventListener('click', () => {
                navigateToBookmark(bm);
            });
            div.querySelector('.bookmark-remove').addEventListener('click', (e) => {
                e.stopPropagation();
                bookmarks.splice(i, 1);
                localStorage.setItem('bi_bookmarks', JSON.stringify(bookmarks));
                updateBookmarkBadge();
                renderBookmarksPanel();
                // Update button in content if visible
                if (currentChapter && currentChapter.id === bm.chapterId) {
                    loadChapter(bm.chapterId);
                }
                showToast('Bookmark removed');
            });
            bookmarksList.appendChild(div);
        });
    }

    function navigateToBookmark(bm) {
        if (currentChapter?.id !== bm.chapterId) {
            loadChapter(bm.chapterId);
        }
        // Find heading
        setTimeout(() => {
            const headings = articleContent.querySelectorAll('h2, h3');
            for (const h of headings) {
                if (h.textContent.trim() === bm.sectionTitle) {
                    h.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    // Flash effect
                    h.style.transition = 'background .3s';
                    h.style.background = 'var(--accent-faint)';
                    setTimeout(() => h.style.background = '', 1500);
                    break;
                }
            }
        }, 100);
        // Close panel on mobile
        if (window.innerWidth <= 900) {
            bookmarksPanel.classList.add('hidden');
        }
    }

    // ──────────────── HIGHLIGHTS ────────────────
    function highlightSelection() {
        const sel = window.getSelection();
        if (!sel.rangeCount || sel.isCollapsed) return;

        const range = sel.getRangeAt(0);
        const text = sel.toString().trim();
        if (!text || !currentChapter) return;

        const mark = document.createElement('mark');
        mark.className = 'user-highlight';
        mark.title = 'Click to remove highlight';
        mark.addEventListener('click', function () {
            const parent = this.parentNode;
            parent.replaceChild(document.createTextNode(this.textContent), this);
            parent.normalize();
            removeHighlightFromStorage(text);
            showToast('Highlight removed');
        });

        try {
            range.surroundContents(mark);
        } catch (e) {
            // If the range spans multiple elements, wrap text nodes individually
            showToast('Cannot highlight across elements');
            return;
        }

        sel.removeAllRanges();

        // Save
        highlights.push({
            chapterId: currentChapter.id,
            text: text
        });
        localStorage.setItem('bi_highlights', JSON.stringify(highlights));
        showToast('Text highlighted');
    }

    function removeHighlightFromStorage(text) {
        highlights = highlights.filter(h => !(h.chapterId === currentChapter.id && h.text === text));
        localStorage.setItem('bi_highlights', JSON.stringify(highlights));
    }

    function restoreHighlights() {
        if (!currentChapter) return;
        const chapterHighlights = highlights.filter(h => h.chapterId === currentChapter.id);
        if (chapterHighlights.length === 0) return;

        const walker = document.createTreeWalker(articleContent, NodeFilter.SHOW_TEXT);
        const textNodes = [];
        while (walker.nextNode()) textNodes.push(walker.currentNode);

        chapterHighlights.forEach(hlData => {
            for (const node of textNodes) {
                const idx = node.textContent.indexOf(hlData.text);
                if (idx > -1 && node.parentElement && !node.parentElement.classList.contains('user-highlight')) {
                    const range = document.createRange();
                    range.setStart(node, idx);
                    range.setEnd(node, idx + hlData.text.length);
                    const mark = document.createElement('mark');
                    mark.className = 'user-highlight';
                    mark.title = 'Click to remove highlight';
                    mark.addEventListener('click', function () {
                        const parent = this.parentNode;
                        parent.replaceChild(document.createTextNode(this.textContent), this);
                        parent.normalize();
                        removeHighlightFromStorage(hlData.text);
                        showToast('Highlight removed');
                    });
                    try {
                        range.surroundContents(mark);
                    } catch (e) { /* skip */ }
                    break;
                }
            }
        });
    }

    // ──────────────── SEARCH ────────────────
    let searchTimeout;
    function handleSearch(query) {
        clearTimeout(searchTimeout);
        if (!query.trim()) {
            searchResults.classList.add('hidden');
            return;
        }
        searchTimeout = setTimeout(() => {
            const results = [];
            const q = query.toLowerCase();
            chapters.forEach(ch => {
                if (ch.isCovered) return;
                const content = chapterContents[ch.id];
                if (!content) return;
                const lines = content.split('\n');
                lines.forEach((line, lineIdx) => {
                    if (line.toLowerCase().includes(q)) {
                        // Clean markdown
                        let clean = line.replace(/^#+\s/, '').replace(/\*\*/g, '').replace(/\*/g, '').trim();
                        if (!clean) return;
                        if (clean.length > 120) clean = clean.substring(0, 120) + '…';
                        // Highlight match
                        const regex = new RegExp(`(${escapeRegex(query)})`, 'gi');
                        const highlighted = clean.replace(regex, '<mark>$1</mark>');
                        results.push({
                            chapterId: ch.id,
                            chapterTitle: ch.title,
                            text: highlighted,
                            lineIdx
                        });
                    }
                });
            });

            searchResults.innerHTML = '';
            if (results.length === 0) {
                searchResults.innerHTML = '<div class="search-no-results">No results found</div>';
            } else {
                const limited = results.slice(0, 20);
                limited.forEach(r => {
                    const div = document.createElement('div');
                    div.className = 'search-result-item';
                    div.innerHTML = `<div class="search-result-chapter">${r.chapterTitle}</div><div class="search-result-text">${r.text}</div>`;
                    div.addEventListener('click', () => {
                        loadChapter(r.chapterId);
                        searchResults.classList.add('hidden');
                        searchInput.value = '';
                        // Try to find and scroll to text
                        setTimeout(() => {
                            const allText = articleContent.innerText;
                            // Find heading near this line
                            const headings = articleContent.querySelectorAll('h1, h2, h3');
                            // Simple approach: search for the plain text
                            const plainQuery = query.toLowerCase();
                            const walker = document.createTreeWalker(articleContent, NodeFilter.SHOW_TEXT);
                            while (walker.nextNode()) {
                                if (walker.currentNode.textContent.toLowerCase().includes(plainQuery)) {
                                    const el = walker.currentNode.parentElement;
                                    if (el) {
                                        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                                        // Briefly highlight
                                        el.style.transition = 'background .3s';
                                        el.style.background = 'var(--highlight)';
                                        setTimeout(() => el.style.background = '', 2000);
                                    }
                                    break;
                                }
                            }
                        }, 200);
                    });
                    searchResults.appendChild(div);
                });
                if (results.length > 20) {
                    const more = document.createElement('div');
                    more.className = 'search-no-results';
                    more.textContent = `and ${results.length - 20} more results…`;
                    searchResults.appendChild(more);
                }
            }
            searchResults.classList.remove('hidden');
        }, 200);
    }

    function escapeRegex(str) {
        return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }

    // ──────────────── THEME ────────────────
    function setupTheme() {
        const saved = localStorage.getItem('bi_theme') || 'light';
        document.documentElement.setAttribute('data-theme', saved);
        updateThemeIcons(saved);
    }

    function toggleTheme() {
        const current = document.documentElement.getAttribute('data-theme');
        const next = current === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', next);
        localStorage.setItem('bi_theme', next);
        updateThemeIcons(next);
    }

    function updateThemeIcons(theme) {
        if (theme === 'dark') {
            sunIcon.classList.add('hidden');
            moonIcon.classList.remove('hidden');
        } else {
            sunIcon.classList.remove('hidden');
            moonIcon.classList.add('hidden');
        }
    }

    // ──────────────── PDF ────────────────
    function savePdf() {
        if (!currentChapter) {
            showToast('Open a chapter first');
            return;
        }

        // Inject print-specific styles that force readable black-on-white
        const printStyle = document.createElement('style');
        printStyle.id = 'pdf-print-style';
        printStyle.textContent = `
            @media print {
                @page {
                    margin: 12mm;
                    size: A4;
                }
                /* Hide everything except content */
                body * { visibility: hidden; }
                #article-content, #article-content * { visibility: visible; }

                /* Position content at top-left */
                #article-content {
                    position: absolute;
                    left: 0;
                    top: 0;
                    width: 100%;
                    display: block !important;
                }

                /* Force light mode colors for print */
                body { background: #fff !important; color: #000 !important; }
                #article-content { background: #fff !important; color: #1a1a1a !important; }
                #article-content h1, #article-content h2, #article-content h3,
                #article-content h4, #article-content h5, #article-content h6 {
                    color: #1a1a1a !important; border-color: #ddd !important;
                }
                #article-content p, #article-content li, #article-content td,
                #article-content span { color: #333 !important; }
                #article-content strong, #article-content b { color: #1a1a1a !important; }
                #article-content a { color: #2563eb !important; }
                #article-content th { background: #f3f4f6 !important; color: #1a1a1a !important; }
                #article-content table {
                    display: table !important; white-space: normal !important; overflow: visible !important;
                }
                #article-content code { background: #f0f0f0 !important; color: #d63384 !important; }
                #article-content pre { background: #f5f5f5 !important; color: #333 !important; }
                #article-content blockquote {
                    background: #f0f4ff !important; border-left-color: #2563eb !important; color: #333 !important;
                }
                #article-content hr { background: #ddd !important; }
                .toc-card-link { background: #f8f8f8 !important; border-color: #ddd !important; color: #1a1a1a !important; }
                .toc-card-num { background: #eef2ff !important; color: #2563eb !important; }
                .user-highlight { background: #fff3a8 !important; border-color: #f0d34d !important; }
                .bookmark-section-btn, .toc-card-arrow { display: none !important; }

                /* Hide UI elements */
                #top-bar, #sidebar, #sidebar-overlay, #reading-progress,
                #context-menu, #toast, #bookmarks-panel { display: none !important; }
                #main-content { margin: 0 !important; padding: 0 !important; }
                #content-area { padding: 0 !important; max-width: none !important; }

                /* Watermarks (inside article flow) */
                .print-wm-header, .print-wm-footer { display: block !important; visibility: visible !important; }
                .print-wm-header {
                    text-align: center; font-size: 8pt; color: #999 !important;
                    font-weight: 600; letter-spacing: .1em;
                    margin-bottom: 12px; padding-bottom: 6px; border-bottom: 1px solid #eee;
                }
                .print-wm-footer {
                    text-align: right; font-size: 8pt; color: #888 !important;
                    font-weight: 600; margin-top: 24px; padding-top: 8px; border-top: 1px solid #ddd;
                }
            }
        `;
        document.head.appendChild(printStyle);

        // Insert watermarks INSIDE the article (flowing with content, no overlap)
        const headerWm = document.createElement('div');
        headerWm.className = 'print-wm-header';
        headerWm.style.display = 'none'; // hidden on screen, shown by print CSS
        headerWm.textContent = 'Banking & Insurance Mid-Term \u2014 Tanvir Mahfuz';
        articleContent.insertBefore(headerWm, articleContent.firstChild);

        const footerWm = document.createElement('div');
        footerWm.className = 'print-wm-footer';
        footerWm.style.display = 'none';
        footerWm.textContent = '\u00a9 Tanvir Mahfuz';
        articleContent.appendChild(footerWm);

        showToast('Print dialog opening \u2014 select "Save as PDF"');

        setTimeout(() => {
            window.print();

            // Cleanup after print dialog closes
            setTimeout(() => {
                if (printStyle.parentNode) printStyle.parentNode.removeChild(printStyle);
                if (headerWm.parentNode) headerWm.parentNode.removeChild(headerWm);
                if (footerWm.parentNode) footerWm.parentNode.removeChild(footerWm);
            }, 500);
        }, 200);
    }

    // ──────────────── CONTEXT MENU ────────────────
    let selectedText = '';

    function showContextMenu(e) {
        const sel = window.getSelection();
        selectedText = sel.toString().trim();
        if (!selectedText) return;

        e.preventDefault();
        contextMenu.classList.remove('hidden');

        // Position
        let x = e.clientX;
        let y = e.clientY;
        const menuW = 200;
        const menuH = 80;
        if (x + menuW > window.innerWidth) x = window.innerWidth - menuW - 10;
        if (y + menuH > window.innerHeight) y = y - menuH;

        contextMenu.style.left = x + 'px';
        contextMenu.style.top = y + 'px';
    }

    function hideContextMenu() {
        contextMenu.classList.add('hidden');
    }

    // ──────────────── READING PROGRESS ────────────────
    function updateReadingProgress() {
        const scrollTop = window.scrollY;
        const docHeight = document.documentElement.scrollHeight - window.innerHeight;
        const progress = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
        readingProgress.style.setProperty('--progress', Math.min(progress, 100) + '%');
    }

    // ──────────────── TOC ACTIVE STATE ────────────────
    function updateActiveTocItem() {
        if (tocHeadings.length === 0) return;
        const scrollTop = window.scrollY + 100;
        let activeIdx = 0;
        for (let i = tocHeadings.length - 1; i >= 0; i--) {
            if (tocHeadings[i].offsetTop <= scrollTop) {
                activeIdx = i;
                break;
            }
        }
        const links = pageToc.querySelectorAll('.toc-link');
        links.forEach((link, i) => {
            link.classList.toggle('active', i === activeIdx);
        });
    }

    // ──────────────── TOAST ────────────────
    let toastTimeout;
    function showToast(msg) {
        toast.textContent = msg;
        toast.classList.remove('hidden');
        toast.classList.add('show');
        clearTimeout(toastTimeout);
        toastTimeout = setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => toast.classList.add('hidden'), 300);
        }, 2000);
    }

    // ──────────────── STYLIZE IN-CONTENT TOC ────────────────
    function stylizeTocLists() {
        // Find all h2 headings that contain "Table of Contents" or similar
        const headings = articleContent.querySelectorAll('h2');
        headings.forEach(h2 => {
            const text = h2.textContent.toLowerCase();
            if (!text.includes('table of contents') && !text.includes('contents')) return;

            // The OL or UL right after this h2 (may be next sibling or after a section-header wrapper)
            let nextEl = h2.nextElementSibling;
            // If wrapped in section-header div, go to the parent's next sibling
            if (h2.parentElement && h2.parentElement.classList.contains('section-header')) {
                nextEl = h2.parentElement.nextElementSibling;
            }

            if (!nextEl || (nextEl.tagName !== 'OL' && nextEl.tagName !== 'UL')) return;

            const list = nextEl;
            list.classList.add('toc-card-list');

            const items = list.querySelectorAll(':scope > li');
            items.forEach((li, idx) => {
                const link = li.querySelector('a');
                if (!link) return;

                const linkText = link.textContent;
                const href = link.getAttribute('href');

                // Clear and rebuild the li content
                li.innerHTML = '';

                const cardLink = document.createElement('a');
                cardLink.className = 'toc-card-link';
                cardLink.href = href || '#';
                cardLink.innerHTML = `
                    <span class="toc-card-num">${idx + 1}</span>
                    <span class="toc-card-text">${linkText}</span>
                    <svg class="toc-card-arrow" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg>
                `;

                // Smooth scroll to section on click — find heading by text match
                cardLink.addEventListener('click', (e) => {
                    e.preventDefault();
                    const searchText = linkText.trim().toLowerCase();
                    const allHeadings = articleContent.querySelectorAll('h1, h2, h3, h4, h5');
                    for (const heading of allHeadings) {
                        const hText = heading.textContent.trim().toLowerCase();
                        if (hText === searchText || hText.includes(searchText)) {
                            heading.scrollIntoView({ behavior: 'smooth', block: 'start' });
                            // Flash highlight effect
                            heading.style.transition = 'background .3s';
                            heading.style.background = 'var(--accent-faint)';
                            setTimeout(() => heading.style.background = '', 1800);
                            break;
                        }
                    }
                });

                li.appendChild(cardLink);
            });
        });
    }

    // ──────────────── COVERED TOPICS ────────────────
    function toggleCoveredTopics() {
        const isOpen = !coveredTopicsContent.classList.contains('hidden');
        coveredTopicsContent.classList.toggle('hidden');
        coveredTopicsBtn.classList.toggle('open');
    }

    // ──────────────── EVENT LISTENERS ────────────────
    function setupEventListeners() {
        // Sidebar toggle
        sidebarToggle.addEventListener('click', () => {
            if (window.innerWidth <= 900) {
                sidebar.classList.toggle('open');
                sidebarOverlay.classList.toggle('hidden');
                setTimeout(() => sidebarOverlay.classList.toggle('visible'), 10);
            } else {
                sidebar.style.transform = sidebar.style.transform === 'translateX(-100%)' ? '' : 'translateX(-100%)';
                const mainContent = $('#main-content');
                const rp = readingProgress;
                if (sidebar.style.transform === 'translateX(-100%)') {
                    mainContent.style.marginLeft = '0';
                    rp.style.left = '0';
                } else {
                    mainContent.style.marginLeft = '';
                    rp.style.left = '';
                }
            }
        });

        sidebarOverlay.addEventListener('click', () => {
            sidebar.classList.remove('open');
            sidebarOverlay.classList.add('hidden');
            sidebarOverlay.classList.remove('visible');
        });

        // Theme
        themeToggle.addEventListener('click', toggleTheme);

        // Search
        searchInput.addEventListener('input', (e) => handleSearch(e.target.value));
        searchInput.addEventListener('focus', () => {
            if (searchInput.value.trim()) handleSearch(searchInput.value);
        });
        document.addEventListener('click', (e) => {
            if (!e.target.closest('#search-container')) {
                searchResults.classList.add('hidden');
            }
        });

        // Keyboard shortcut
        document.addEventListener('keydown', (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
                e.preventDefault();
                searchInput.focus();
            }
            if (e.key === 'Escape') {
                searchResults.classList.add('hidden');
                searchInput.blur();
                hideContextMenu();
            }
        });

        // Bookmarks
        bookmarkBtn.addEventListener('click', () => {
            bookmarksPanel.classList.toggle('hidden');
            renderBookmarksPanel();
        });
        closeBookmarks.addEventListener('click', () => {
            bookmarksPanel.classList.add('hidden');
        });

        // PDF
        pdfBtn.addEventListener('click', savePdf);

        // Covered Topics
        coveredTopicsBtn.addEventListener('click', toggleCoveredTopics);

        // Context menu
        document.addEventListener('mouseup', (e) => {
            setTimeout(() => {
                const sel = window.getSelection();
                const text = sel.toString().trim();
                if (text && text.length > 1 && articleContent.contains(sel.anchorNode)) {
                    showContextMenu(e);
                }
            }, 10);
        });

        document.addEventListener('mousedown', (e) => {
            if (!e.target.closest('#context-menu')) {
                hideContextMenu();
            }
        });

        ctxGoogle.addEventListener('click', () => {
            if (selectedText) {
                window.open('https://www.google.com/search?q=' + encodeURIComponent(selectedText), '_blank');
            }
            hideContextMenu();
        });

        ctxHighlight.addEventListener('click', () => {
            highlightSelection();
            hideContextMenu();
        });

        // Scroll events
        let scrollTick = false;
        window.addEventListener('scroll', () => {
            if (!scrollTick) {
                requestAnimationFrame(() => {
                    updateReadingProgress();
                    updateActiveTocItem();
                    scrollTick = false;
                });
                scrollTick = true;
            }
        });
    }

    // ──────────────── START ────────────────
    init();

})();
