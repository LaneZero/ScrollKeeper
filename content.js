(() => {
    const STORAGE_KEY = "scrollkeeper_marks";
    let lastPosition = null;
    const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
    const titleOverlays = new Map();

    function isOptionKey(e) {
        // Mac: use Alt (Option) | Windows/Linux: also use Alt
        return e.altKey;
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

    // Title toggle with proper positioning
    function toggleTitle(badge, title) {
        if (!title) return;
        const id = badge.dataset.slot;

        // If title already shown → hide
        if (titleOverlays.has(id)) {
            titleOverlays.get(id).remove();
            titleOverlays.delete(id);
            return;
        }

        // Remove any other titles shown
        for (let overlay of titleOverlays.values()) {
            overlay.remove();
        }
        titleOverlays.clear();

        // Create overlay
        const overlay = document.createElement("div");
        overlay.className = "scrollkeeper-title-overlay";
        overlay.innerText = title;
        overlay.style.top = "-28px"; // show above badge
        overlay.style.left = "30px"; // slight right
        badge.appendChild(overlay);
        titleOverlays.set(id, overlay);
    }

    function renderAllMarkers(pageMarks) {
        document.querySelectorAll(".scrollkeeper-badge, .scrollkeeper-line").forEach(e => e.remove());
        titleOverlays.clear();

        const sortedMarks = Object.entries(pageMarks).sort((a, b) => a[1].y - b[1].y);
        let lastBadgeCenter = null;

        sortedMarks.forEach(([num, data]) => {
            const badge = document.createElement("div");
            badge.className = "scrollkeeper-badge";
            badge.dataset.slot = num;
            badge.style.top = data.y + "px";
            badge.innerHTML = `<span>${num}</span>`;
            badge.addEventListener("click", () => toggleTitle(badge, data.title));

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
        if (title && title.length > 30) {
            title = title.substring(0, 30);
        }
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
        const optKey = isOptionKey(e);

        if (!isNaN(numKey) && numKey >= 0 && numKey <= 9) {
            let marks = await loadMarks();
            const pageKey = getPageKey();

            if (optKey && numKey >= 1 && numKey <= 9) {
                e.preventDefault();
                await saveBookmark(numKey);
            } else if (!optKey && numKey >= 1 && numKey <= 9) {
                if (marks[pageKey] && marks[pageKey][numKey]) {
                    lastPosition = window.scrollY;
                    window.scrollTo({ top: marks[pageKey][numKey].y, behavior: 'smooth' });
                }
            } else if (optKey && numKey === 0) {
                if (lastPosition !== null) {
                    window.scrollTo({ top: lastPosition, behavior: 'smooth' });
                }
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

    // Listen for page updates (delete/edit from popup)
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