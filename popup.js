/**
 * Generate page key from URL (origin + pathname)
 */
function getPageKey(url) {
    try {
        const u = new URL(url);
        return u.origin + u.pathname;
    } catch {
        return null;
    }
}

/**
 * Render the bookmark list in the popup
 * Fixed Bug 1: Now uses actual Y positions for navigation
 */
function renderList(marks, pageKey) {
    const listDiv = document.getElementById("bookmarkList");
    listDiv.innerHTML = "";
    
    // Update bookmark count display
    const count = marks[pageKey] ? Object.keys(marks[pageKey]).length : 0;
    document.getElementById("bookmarkCount").textContent = count;
    
    if (!marks[pageKey]) return;

    // Sort bookmarks by Y position and render
    Object.entries(marks[pageKey])
        .sort((a, b) => a[1].y - b[1].y) // Sort by Y position
        .forEach(([num, data]) => {
            const div = document.createElement("div");
            div.className = "bookmark-item";
            
            // Create clickable text element
            const text = document.createElement("div");
            text.className = "bookmark-text";
            text.innerText = `${num} ${data.title || ""}`;
            
            // Fixed Bug 1: Navigate to correct Y position when clicked
            text.onclick = () => {
                chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
                    chrome.scripting.executeScript({
                        target: { tabId: tabs[0].id },
                        func: (yPosition) => {
                            // Scroll to the exact Y position
                            window.scrollTo({ top: yPosition, behavior: 'smooth' });
                        },
                        args: [data.y] // Pass the actual Y position, not the old data.y
                    });
                });
            };

            // Create edit button
            const editBtn = document.createElement("button");
            editBtn.textContent = "✏";
            editBtn.title = "Edit bookmark title";
            editBtn.onclick = () => {
                const newTitle = prompt("Edit title (max 30 chars):", data.title || "");
                if (newTitle !== null) {
                    // Update title and save to storage
                    marks[pageKey][num].title = newTitle.substring(0, 30);
                    chrome.storage.local.set({ scrollkeeper_marks: marks }, () => {
                        renderList(marks, pageKey);
                        // Notify content script to update page markers
                        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
                            chrome.tabs.sendMessage(tabs[0].id, { action: "updatePageMarkers" });
                        });
                    });
                }
            };

            // Create delete button
            const delBtn = document.createElement("button");
            delBtn.textContent = "🗑";
            delBtn.title = "Delete bookmark";
            delBtn.onclick = () => {
                if (confirm("Are you sure you want to delete this bookmark?")) {
                    // Delete bookmark and save to storage
                    delete marks[pageKey][num];
                    chrome.storage.local.set({ scrollkeeper_marks: marks }, () => {
                        renderList(marks, pageKey);
                        // Notify content script to update page markers
                        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
                            chrome.tabs.sendMessage(tabs[0].id, { action: "updatePageMarkers" });
                        });
                    });
                }
            };

            // Assemble the bookmark item
            div.appendChild(text);
            div.appendChild(editBtn);
            div.appendChild(delBtn);
            listDiv.appendChild(div);
        });
}

/**
 * Initialize popup when opened
 */
chrome.tabs.query({ active: true, currentWindow: true }, function(tabs) {
    const pageKey = getPageKey(tabs[0].url);
    if (pageKey) {
        chrome.storage.local.get(["scrollkeeper_marks", "scrollkeeper_visible"], result => { // CHANGE: Also get visibility state
            const marks = result.scrollkeeper_marks || {};
            renderList(marks, pageKey);

            // CHANGE: Load visibility state and set checkbox
            const visible = result.scrollkeeper_visible !== undefined ? result.scrollkeeper_visible : true; // Default to true
            const checkbox = document.getElementById("visibilityToggle");
            checkbox.checked = visible;

            // CHANGE: Handle checkbox change
            checkbox.addEventListener("change", () => {
                const newVisible = checkbox.checked;
                chrome.storage.local.set({ scrollkeeper_visible: newVisible }, () => {
                    // Send message to content script to toggle visibility
                    chrome.tabs.sendMessage(tabs[0].id, { action: "toggleVisibility", visible: newVisible });
                });
            });
        });
    } else {
        // Handle case where URL cannot be parsed
        document.getElementById("bookmarkCount").textContent = "0";
        document.getElementById("bookmarkList").innerHTML = "<div style='text-align: center; color: #999;'>Cannot load bookmarks for this page</div>";
    }
});