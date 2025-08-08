(() => {
    const STORAGE_KEY = "scrollkeeper_marks";
    let lastPosition = null;
    const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;

    function isOptionKey(e) {
        return isMac ? e.altKey : e.metaKey;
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

    function renderAllMarkers(pageMarks) {
        document.querySelectorAll(".scrollkeeper-badge, .scrollkeeper-line").forEach(e => e.remove());

        const sortedMarks = Object.entries(pageMarks).sort((a, b) => a[1] - b[1]);
        let lastBadgeCenter = null;

        sortedMarks.forEach(([num, yPos]) => {
            const badge = document.createElement("div");
            badge.className = "scrollkeeper-badge";
            badge.style.top = yPos + "px";
            badge.innerHTML = `<span>${num}</span>`;
            document.body.appendChild(badge);

            const badgeCenter = yPos + 12; // half badge height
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

    async function handleKey(e) {
        const numKey = parseInt(e.key, 10);
        const optKey = isOptionKey(e);

        if (!isNaN(numKey) && numKey >= 0 && numKey <= 9) {
            let marks = await loadMarks();
            const pageKey = getPageKey();

            if (optKey && numKey >= 1 && numKey <= 9) {
                e.preventDefault();
                if (!marks[pageKey]) marks[pageKey] = {};
                marks[pageKey][numKey] = window.scrollY;
                await saveMarks(marks);
                renderAllMarkers(marks[pageKey]);
                showMarker();
            }
            else if (!optKey && numKey >= 1 && numKey <= 9) {
                if (marks[pageKey] && marks[pageKey][numKey] !== undefined) {
                    lastPosition = window.scrollY;
                    window.scrollTo({ top: marks[pageKey][numKey], behavior: 'smooth' });
                }
            }
            else if (optKey && numKey === 0) {
                if (lastPosition !== null) {
                    window.scrollTo({ top: lastPosition, behavior: 'smooth' });
                }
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
            marks[pageKey][slot] = window.scrollY;
            await saveMarks(marks);
            renderAllMarkers(marks[pageKey]);
            showMarker();
        } else {
            alert("Max 9 marks per page reached.");
        }
    });

    window.addEventListener("keydown", handleKey, true);

    (async () => {
        const marks = await loadMarks();
        const pageKey = getPageKey();
        if (marks[pageKey]) renderAllMarkers(marks[pageKey]);
    })();
})();