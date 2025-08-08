(() => {
    const STORAGE_KEY = "scrollkeeper_marks";
    let lastPosition = null;
    const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
    let activeTitlePanel = null;
    let activeLine = null;
    let activeSlot = null;

    function isSaveKey(e) {
        return isMac ? e.altKey : e.metaKey; // Mac: Option, Windows: Win key
    }

    function isJumpKey(e) {
        return isMac ? (!e.altKey && !e.metaKey) : (e.altKey && !e.metaKey); // Mac: Plain number, Win: Alt+number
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

    function hideTitlePanel() {
        if (activeTitlePanel) {
            activeTitlePanel.remove();
            activeTitlePanel = null;
        }
        if (activeLine) {
            activeLine.remove();
            activeLine = null;
        }
        activeSlot = null;
    }

    function toggleTitlePanel(badge, data, slot) {
        // If same slot is active → hide
        if (activeSlot === slot) {
            hideTitlePanel();
            return;
        }
        hideTitlePanel();
        if (!data.title) return;

        // Get badge position
        const badgeRect = badge.getBoundingClientRect();
        const topPos = badgeRect.top + window.scrollY;

        // Create title panel aligned with badge
        const panel = document.createElement("div");
        panel.className = "scrollkeeper-title-panel";
        panel.style.top = (topPos - 12) + "px"; // align vertically with badge
        panel.innerText = data.title;
        document.body.appendChild(panel);
        activeTitlePanel = panel;
        activeSlot = slot;

        // Create horizontal line from badge to panel
        const line = document.createElement("div");
        line.className = "scrollkeeper-title-line";
        line.style.top = (topPos + 12) + "px"; // vertically center line with badge
        line.style.left = (badgeRect.right + window.scrollX) + "px"; // start at badge
        line.style.width = (window.innerWidth - badgeRect.right) + "px"; // extend to right edge
        document.body.appendChild(line);
        activeLine = line;

        // Animate panel slide
        requestAnimationFrame(() => {
            panel.classList.add("visible");
        });
    }

    function renderAllMarkers(pageMarks) {
        document.querySelectorAll(".scrollkeeper-badge, .scrollkeeper-line").forEach(e => e.remove());
        hideTitlePanel();

        const sortedMarks = Object.entries(pageMarks).sort((a, b) => a[1].y - b[1].y);
        let lastBadgeCenter = null;

        sortedMarks.forEach(([num, data]) => {
            const badge = document.createElement("div");
            badge.className = "scrollkeeper-badge";
            badge.dataset.slot = num;
            badge.style.top = data.y + "px";
            badge.innerHTML = `<span>${num}</span>`;
            badge.addEventListener("click", () => toggleTitlePanel(badge, data, num));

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
        if (title) title = title.substring(0, 30);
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
        let marks = await loadMarks();
        const pageKey = getPageKey();

        if (!isNaN(numKey) && numKey >= 1 && numKey <= 9) {
            if (isSaveKey(e)) {
                e.preventDefault();
                await saveBookmark(numKey);
            } else if (isJumpKey(e)) {
                if (marks[pageKey] && marks[pageKey][numKey]) {
                    lastPosition = window.scrollY;
                    window.scrollTo({ top: marks[pageKey][numKey].y, behavior: 'smooth' });
                }
            }
        } else if (numKey === 0 && isSaveKey(e)) {
            if (lastPosition !== null) {
                window.scrollTo({ top: lastPosition, behavior: 'smooth' });
            }
        }
    }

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

    // Handle delete/update from popup menu
    chrome.runtime.onMessage.addListener((msg) => {
        if (msg.action === "updatePageMarkers") {
            const pageKey = getPageKey();
            loadMarks().then(marks => {
                if (!marks[pageKey] || !marks[pageKey][activeSlot]) {
                    hideTitlePanel(); // If the active slot was deleted
                }
                if (marks[pageKey]) renderAllMarkers(marks[pageKey]);
                else document.querySelectorAll(".scrollkeeper-badge, .scrollkeeper-line").forEach(e => e.remove());
            });
        }
    });

    window.addEventListener("keydown", handleKey, true);

    (async () => {
        const marks = await loadMarks();
        const pageKey = getPageKey();
        if (marks[pageKey]) renderAllMarkers(marks[pageKey]);
    })();
})();