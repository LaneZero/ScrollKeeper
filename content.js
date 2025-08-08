(() => {
    const STORAGE_KEY = "scrollkeeper_marks";
    let lastPosition = null;
    const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
    let activeTitlePanel = null;
    let activeLine = null;

    // Detect Option key (Mac: Option for save; Windows/Linux: Meta for save)
    function isSaveKey(e) {
        if (isMac) {
            return e.altKey; // Option key saves
        } else {
            return e.metaKey; // Windows key saves
        }
    }

    // Detect Jump key (Mac: just number; Windows/Linux: Alt key)
    function isJumpKey(e) {
        if (isMac) {
            return !e.altKey && !e.metaKey;
        } else {
            return e.altKey && !e.metaKey;
        }
    }

    function getPageKey() {
        return location.origin + location.pathname;
    }

    async function loadMarks() {
        return new Promise(resolve => {
            chrome.storage.local.get([STORAGE_KEY], result => {
                resolve(result[STORAGE_KEY] || {});
            });
        });
    }

    async function saveMarks(marks) {
        return new Promise(resolve => {
            chrome.storage.local.set({ [STORAGE_KEY]: marks }, resolve);
        });
    }

    function showMarker() {
        const marker = document.createElement("div");
        marker.className = "scrollkeeper-marker";
        document.body.appendChild(marker);
        setTimeout(() => marker.remove(), 1000);
    }

    // Show title in a right sliding panel with line
    function toggleTitlePanel(badge, data) {
        // Hide if active
        if (activeTitlePanel) {
            activeTitlePanel.remove();
            activeTitlePanel = null;
        }
        if (activeLine) {
            activeLine.remove();
            activeLine = null;
        }

        // If no title, don't show
        if (!data.title) return;

        // Create sliding panel
        const panel = document.createElement("div");
        panel.className = "scrollkeeper-title-panel";
        panel.innerText = data.title;
        document.body.appendChild(panel);
        activeTitlePanel = panel;

        // Position line from badge to panel
        const badgeRect = badge.getBoundingClientRect();
        const panelRect = panel.getBoundingClientRect();

        const line = document.createElement("div");
        line.className = "scrollkeeper-title-line";
        line.style.top = (badgeRect.top + window.scrollY + 12) + "px";
        line.style.right = (window.innerWidth - badgeRect.left + 2) + "px";
        line.style.width = (window.innerWidth - badgeRect.right + panel.offsetWidth) + "px";

        document.body.appendChild(line);
        activeLine = line;

        // Animate panel
        requestAnimationFrame(() => {
            panel.classList.add("visible");
        });
    }

    function renderAllMarkers(pageMarks) {
        document.querySelectorAll(".scrollkeeper-badge, .scrollkeeper-line").forEach(e => e.remove());

        const sortedMarks = Object.entries(pageMarks).sort((a, b) => a[1].y - b[1].y);
        let lastBadgeCenter = null;

        sortedMarks.forEach(([num, data]) => {
            const badge = document.createElement("div");
            badge.className = "scrollkeeper-badge";
            badge.dataset.slot = num;
            badge.style.top = data.y + "px";
            badge.innerHTML = `<span>${num}</span>`;
            badge.addEventListener("click", () => toggleTitlePanel(badge, data));

            document.body.appendChild(badge);

            const badgeCenter = data.y + 12;
            if (lastBadgeCenter !== null) {
                const line = document.createElement("div");
                line.className = "scrollkeeper-line";
                line.style.top = lastBadgeCenter + "px";
                line.style.height = (badgeCenter - lastBadgeCenter) + "px";
                document.body.appendChild(line);
            }
            lastBadgeCenter = badgeCenter;
        });
    }

    async function saveBookmark(slot) {
        let title = prompt("Enter a title for this bookmark (optional, max 30 chars):", "");
        if (title) title = title.substring(0, 30); // Prevent XSS
        let marks = await loadMarks();
        const pageKey = getPageKey();
        if (!marks[pageKey]) marks[pageKey] = {};
        marks[pageKey][slot] = { y: window.scrollY, title: title || "" };
        await saveMarks(marks);
        renderAllMarkers(marks[pageKey]);
        showMarker();
    }

    async function handleKey(e) {
        const numKey = parseInt(e.key, 10);

        if (!isNaN(numKey) && numKey >= 1 && numKey <= 9) {
            let marks = await loadMarks();
            const pageKey = getPageKey();

            if (isSaveKey(e)) {
                e.preventDefault();
                await saveBookmark(numKey);
            } else if (isJumpKey(e)) {
                if (marks[pageKey] && marks[pageKey][numKey]) {
                    lastPosition = window.scrollY;
                    window.scrollTo({ top: marks[pageKey][numKey].y, behavior: 'smooth' });
                }
            }
        } else if (!isNaN(numKey) && numKey === 0 && isSaveKey(e)) {
            if (lastPosition !== null) {
                window.scrollTo({ top: lastPosition, behavior: 'smooth' });
            }
        }
    }

    // Context menu save
    document.addEventListener('ScrollKeeperContextMark', async () => {
        let marks = await loadMarks();
        const pageKey = getPageKey();
        if (!marks[pageKey]) marks[pageKey] = {};

        let slot = 1;
        while (slot <= 9 && marks[pageKey][slot] !== undefined) slot++;

        if (slot <= 9) {
            await saveBookmark(slot);
        } else {
            alert("Max 9 marks per page reached.");
        }
    });

    // Listen for update from popup
    chrome.runtime.onMessage.addListener((msg) => {
        if (msg.action === "updatePageMarkers") {
            const pageKey = getPageKey();
            loadMarks().then(marks => {
                if (marks[pageKey]) renderAllMarkers(marks[pageKey]);
                else document.querySelectorAll(".scrollkeeper-badge, .scrollkeeper-line").forEach(e => e.remove());
            });
        }
    });

    window.addEventListener("keydown", handleKey, true);

    // Initial render
    (async () => {
        const marks = await loadMarks();
        const pageKey = getPageKey();
        if (marks[pageKey]) renderAllMarkers(marks[pageKey]);
    })();
})();