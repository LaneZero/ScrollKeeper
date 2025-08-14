(() => {
    const STORAGE_KEY = "scrollkeeper_marks";
    const VISIBILITY_KEY = "scrollkeeper_visible"; // CHANGE: New key for visibility state
    let lastScrollPosition = null;
    const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
    let activeTitle = null;
    let activeSlot = null;
    let titlesVisibleGlobally = false;
    let bookmarksVisible = true; // CHANGE: Default to visible

    /**
     * Check if the current key combination is for saving bookmarks
     * Mac: Option key, Windows/Linux: Windows/Meta key
     */
    function isSaveKey(e) {
        return isMac ? e.altKey : e.metaKey;
    }
    
    /**
     * Check if the current key combination is for jumping to bookmarks
     * Mac: No modifiers, Windows/Linux: Alt key only
     */
    function isJumpKey(e) {
        return isMac ? (!e.altKey && !e.metaKey && !e.ctrlKey && !e.shiftKey) : (e.altKey && !e.metaKey && !e.ctrlKey && !e.shiftKey);
    }
    
    /**
     * Generate unique key for current page (origin + pathname)
     */
    function getPageKey() {
        return location.origin + location.pathname;
    }

    /**
     * Get accurate scroll position that matches browser scrollbar position exactly
     * Fixed: Calculates the exact position where the scrollbar thumb is located
     */
    function getScrollPosition() {
        // Get the current scroll position from the top of the document
        const scrollTop = Math.max(
            window.pageYOffset || 0,
            document.documentElement.scrollTop || 0,
            document.body.scrollTop || 0
        );
        
        // Get total scrollable height
        const scrollHeight = Math.max(
            document.documentElement.scrollHeight || 0,
            document.body.scrollHeight || 0
        );
        
        // Get viewport height
        const clientHeight = window.innerHeight || document.documentElement.clientHeight || 0;
        
        // Calculate maximum scrollable distance
        const maxScroll = Math.max(0, scrollHeight - clientHeight);
        
        // Calculate scroll percentage (where 0 = top, 1 = bottom)
        const scrollPercent = maxScroll > 0 ? Math.min(1, Math.max(0, scrollTop / maxScroll)) : 0;
        
        // Return precise positioning data
        return {
            position: Math.round(scrollTop),
            percentage: scrollPercent,
            maxScroll: maxScroll,
            scrollHeight: scrollHeight,
            clientHeight: clientHeight
        };
    }

    /**
     * Convert scroll percentage back to Y position for current page dimensions
     */
    function percentageToPosition(percentage) {
        const scrollHeight = document.documentElement.scrollHeight || document.body.scrollHeight;
        const clientHeight = window.innerHeight || document.documentElement.clientHeight;
        const maxScroll = scrollHeight - clientHeight;
        
        return Math.round(percentage * maxScroll);
    }

    /**
     * Scroll to specific percentage position (matches scrollbar behavior)
     */
    function scrollToPosition(yPosition) {
        // Ensure position is within valid bounds
        const scrollHeight = document.documentElement.scrollHeight || document.body.scrollHeight;
        const clientHeight = window.innerHeight || document.documentElement.clientHeight;
        const maxScroll = scrollHeight - clientHeight;
        
        const targetPosition = Math.min(Math.max(0, yPosition), maxScroll);
        
        window.scrollTo({ 
            top: targetPosition, 
            behavior: 'smooth'
        });
    }

    /**
     * Load all bookmarks from Chrome storage
     */
    async function loadMarks() {
        return new Promise(resolve => {
            chrome.storage.local.get([STORAGE_KEY], result => {
                resolve(result[STORAGE_KEY] || {});
            });
        });
    }

    /**
     * Save bookmarks to Chrome storage
     */
    async function saveMarks(marks) {
        return new Promise(resolve => {
            chrome.storage.local.set({ [STORAGE_KEY]: marks }, resolve);
        });
    }

    // CHANGE: Function to load visibility state
    async function loadVisibility() {
        return new Promise(resolve => {
            chrome.storage.local.get([VISIBILITY_KEY], result => {
                resolve(result[VISIBILITY_KEY] !== undefined ? result[VISIBILITY_KEY] : true); // Default true
            });
        });
    }

    // CHANGE: Function to save visibility state
    async function saveVisibility(visible) {
        return new Promise(resolve => {
            chrome.storage.local.set({ [VISIBILITY_KEY]: visible }, resolve);
        });
    }

    /**
     * Show visual feedback when saving a bookmark
     */
    function showMarker() {
        const marker = document.createElement("div");
        marker.className = "scrollkeeper-marker";
        document.body.appendChild(marker);
        setTimeout(() => marker.remove(), 1500);
    }

    /**
     * Hide currently active title display with smooth animation
     */
    function hideActiveTitle() {
        if (activeTitle) {
            activeTitle.style.opacity = '0';
            activeTitle.style.transform = 'translateX(-100%) scale(0.9)';
            setTimeout(() => {
                if (activeTitle) activeTitle.remove();
                activeTitle = null;
                activeSlot = null;
            }, 200);
        }
    }

    /**
     * Toggle title display for a specific bookmark badge
     */
    function toggleTitle(badge, data, slot) {
        if (activeSlot === slot) {
            hideActiveTitle();
            return;
        }
        hideActiveTitle();
        if (!data.title) return;
        
        const rect = badge.getBoundingClientRect();
        const titleBox = document.createElement("div");
        titleBox.className = "scrollkeeper-inline-title";
        titleBox.innerText = data.title;
        
        // CHANGE: Set top relative to viewport since badge is fixed (no scrollY needed)
        titleBox.style.top = `${rect.top}px`; // Simplified for fixed position
        titleBox.style.left = `${rect.left - 8}px`; // Position to the left of badge
        titleBox.style.transform = "translateX(-100%) scale(0.9)";
        titleBox.style.opacity = "0";
        titleBox.style.position = "fixed"; // CHANGE: Use fixed position to match badge
        
        document.body.appendChild(titleBox);
        
        // Smooth entrance animation
        requestAnimationFrame(() => {
            titleBox.style.transform = "translateX(-100%) scale(1)";
            titleBox.style.opacity = "1";
        });
        
        activeTitle = titleBox;
        activeSlot = slot;
    }

    /**
     * Render all bookmark markers with precise positioning based on scroll percentage
     */
    function renderAllMarkers(pageMarks) {
        // Remove existing markers and titles
        document.querySelectorAll(".scrollkeeper-badge, .scrollkeeper-line, .scrollkeeper-inline-title, .scrollkeeper-marker").forEach(e => e.remove());
        hideActiveTitle();

        // CHANGE: If bookmarks are hidden, don't render anything
        if (!bookmarksVisible) return;

        // Sort bookmarks by their percentage (which represents scrollbar position)
        const sortedMarks = Object.entries(pageMarks).sort((a, b) => (a[1].percentage || 0) - (b[1].percentage || 0));
        let lastBadgeCenter = null;

        // CHANGE: Get viewport height for fixed top calculation
        const viewportHeight = window.innerHeight;
        const badgeHeight = 36; // CHANGE: Updated to match CSS height (36px)
        const offset = 10; // Small offset from top/bottom edges of viewport

        sortedMarks.forEach(([num, data]) => {
            // CHANGE: Calculate top based on percentage and viewport (for fixed position, simulating scrollbar thumb)
            const percentage = data.percentage !== undefined ? data.percentage : 0;
            const y = Math.round(percentage * (viewportHeight - badgeHeight - (2 * offset))) + offset; // top from 0 to viewportHeight - badgeHeight

            // Create numbered badge
            const badge = document.createElement("div");
            badge.className = "scrollkeeper-badge";
            badge.dataset.slot = num;
            badge.style.position = "fixed"; // CHANGE: Use fixed position to stay in viewport
            badge.style.top = `${y}px`;
            badge.style.right = "25px"; // Kept as is, near scrollbar
            badge.innerHTML = `<span class="badge-number">${num}</span>`;
            
            // Add click handler
            badge.addEventListener("click", () => toggleTitle(badge, data, num));
            document.body.appendChild(badge);

            // Show title if globally visible
            if (titlesVisibleGlobally && data.title) {
                const titleBox = document.createElement("div");
                titleBox.className = "scrollkeeper-inline-title scrollkeeper-title-visible";
                titleBox.innerText = data.title;
                titleBox.style.position = "fixed"; // CHANGE: Use fixed position
                titleBox.style.top = `${y}px`; // Align with badge
                titleBox.style.right = "65px";
                document.body.appendChild(titleBox);
            }

            // Draw elegant connecting lines between badges - perfectly centered
            const badgeCenter = y + (badgeHeight / 2); // CHANGE: Badge center based on fixed top
            if (lastBadgeCenter !== null) {
                const line = document.createElement("div");
                line.className = "scrollkeeper-line";
                line.style.position = "fixed"; // CHANGE: Use fixed position for lines
                line.style.top = `${lastBadgeCenter}px`;
                line.style.right = "43px"; // Perfectly centered: 25px (badge right) + 20px (badge radius) - 2px (line half-width)
                line.style.height = `${badgeCenter - lastBadgeCenter}px`;
                document.body.appendChild(line);
            }
            lastBadgeCenter = badgeCenter;
        });
    }

    /**
     * Save a new bookmark at the current scroll position using percentage
     */
    async function saveBookmark(slot) {
        const scrollData = getScrollPosition();
        let marks = await loadMarks();
        const pageKey = getPageKey();
        if (!marks[pageKey]) marks[pageKey] = {};

        // Check for overlapping bookmarks using percentage
        const overlap = Object.entries(marks[pageKey]).find(([_, data]) => {
            const existingPercentage = data.percentage !== undefined ? data.percentage : 0;
            return Math.abs(existingPercentage - scrollData.percentage) <= 0.02; // 2% tolerance
        });
        
        if (overlap) {
            alert("A bookmark already exists near this position.");
            return;
        }

        // Get optional title from user
        let title = prompt("Enter a title for this bookmark (optional, max 30 chars):", "");
        if (title) title = title.substring(0, 30);

        // Save bookmark with percentage for accurate positioning
        marks[pageKey][slot] = { 
            y: scrollData.position, // Keep for backward compatibility
            percentage: scrollData.percentage, // Primary positioning method
            title: title || "" 
        };
        
        await saveMarks(marks);
        renderAllMarkers(marks[pageKey]);
        showMarker();
    }

    /**
     * Handle keyboard shortcuts
     */
    async function handleKey(e) {
        const numKey = parseInt(e.key, 10);
        const marks = await loadMarks();
        const pageKey = getPageKey();

        // CHANGE: Toggle bookmarks visibility - Cross-platform: Mac: Command + Option + V, Windows/Linux: Ctrl + Alt + V
        const isVisibilityToggle = (isMac ? e.metaKey && e.altKey : e.ctrlKey && e.altKey) && e.key.toLowerCase() === "v";
        if (isVisibilityToggle) {
            e.preventDefault();
            e.stopPropagation();
            bookmarksVisible = !bookmarksVisible;
            await saveVisibility(bookmarksVisible); // Save to storage
            
            // Show feedback to user
            const feedback = document.createElement("div");
            feedback.className = "scrollkeeper-feedback";
            feedback.textContent = bookmarksVisible ? "Bookmarks visible" : "Bookmarks hidden";
            document.body.appendChild(feedback);
            setTimeout(() => feedback.remove(), 2000);
            
            if (marks[pageKey]) {
                renderAllMarkers(marks[pageKey]);
            }
            return;
        }

        // Toggle all titles visibility - Ctrl+Alt+Shift+Q
        if (e.ctrlKey && e.altKey && e.shiftKey && e.key.toLowerCase() === "q") {
            e.preventDefault();
            e.stopPropagation();
            titlesVisibleGlobally = !titlesVisibleGlobally;
            
            // Show feedback to user
            const feedback = document.createElement("div");
            feedback.className = "scrollkeeper-feedback";
            feedback.textContent = titlesVisibleGlobally ? "All titles visible" : "All titles hidden";
            document.body.appendChild(feedback);
            setTimeout(() => feedback.remove(), 2000);
            
            if (marks[pageKey]) {
                renderAllMarkers(marks[pageKey]);
            }
            return;
        }

        // Handle number key combinations (1-9)
        if (!isNaN(numKey) && numKey >= 1 && numKey <= 9) {
            if (isSaveKey(e)) {
                // Save bookmark
                e.preventDefault();
                e.stopPropagation();
                await saveBookmark(numKey);
            } else if (isJumpKey(e)) {
                // Jump to bookmark
                e.preventDefault();
                e.stopPropagation();
                if (marks[pageKey] && marks[pageKey][numKey]) {
                    lastScrollPosition = getScrollPosition().position;
                    const targetY = marks[pageKey][numKey].percentage !== undefined 
                        ? percentageToPosition(marks[pageKey][numKey].percentage)
                        : marks[pageKey][numKey].y || 0;
                    scrollToPosition(targetY);
                }
            }
        } 
        // Handle "go back" functionality (key 0)
        else if (numKey === 0 && isSaveKey(e)) {
            e.preventDefault();
            e.stopPropagation();
            if (lastScrollPosition !== null) {
                scrollToPosition(lastScrollPosition);
            }
        }
    }

    /**
     * Handle context menu bookmark creation
     */
    document.addEventListener('ScrollKeeperContextMark', async () => {
        let marks = await loadMarks();
        const pageKey = getPageKey();
        if (!marks[pageKey]) marks[pageKey] = {};
        
        // Find next available slot (1-9)
        let slot = 1;
        while (slot <= 9 && marks[pageKey][slot] !== undefined) {
            slot++;
        }
        
        if (slot <= 9) {
            await saveBookmark(slot);
        } else {
            alert("Maximum 9 bookmarks per page reached.");
        }
    });

    /**
     * Handle messages from popup to update page markers
     */
    chrome.runtime.onMessage.addListener(msg => {
        if (msg.action === "updatePageMarkers") {
            const pageKey = getPageKey();
            loadMarks().then(marks => {
                // Hide active title if the bookmark was deleted
                if (!marks[pageKey] || !marks[pageKey][activeSlot]) {
                    hideActiveTitle();
                }
                // Re-render all markers
                if (marks[pageKey]) {
                    renderAllMarkers(marks[pageKey]);
                } else {
                    document.querySelectorAll(".scrollkeeper-badge, .scrollkeeper-line, .scrollkeeper-inline-title").forEach(e => e.remove());
                }
            });
        } else if (msg.action === "toggleVisibility") { // CHANGE: New action for visibility toggle from popup
            bookmarksVisible = msg.visible;
            saveVisibility(bookmarksVisible); // Sync to storage
            const pageKey = getPageKey();
            loadMarks().then(marks => {
                if (marks[pageKey]) {
                    renderAllMarkers(marks[pageKey]);
                }
            });
        }
    });

    // Set up event listeners
    window.addEventListener("keydown", handleKey, true);

    // Handle window resize to reposition markers
    window.addEventListener("resize", () => {
        const pageKey = getPageKey();
        loadMarks().then(marks => {
            if (marks[pageKey]) {
                setTimeout(() => renderAllMarkers(marks[pageKey]), 100);
            }
        });
    });

    // Initialize extension on page load
    (async () => {
        const marks = await loadMarks();
        bookmarksVisible = await loadVisibility(); // CHANGE: Load visibility state
        const pageKey = getPageKey();
        if (marks[pageKey]) {
            renderAllMarkers(marks[pageKey]);
        }
    })();
})();