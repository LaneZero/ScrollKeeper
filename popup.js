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
 * Convert scroll percentage to Y position for current page dimensions
 */
function percentageToPosition(percentage, storedScrollHeight, tabId, callback) {
    chrome.scripting.executeScript({
        target: { tabId: tabId },
        func: (percentage, storedScrollHeight) => {
            const scrollHeight = document.documentElement.scrollHeight || document.body.scrollHeight;
            const clientHeight = window.innerHeight || document.documentElement.clientHeight;
            const maxScroll = scrollHeight - clientHeight;
            if (storedScrollHeight && Math.abs(scrollHeight - storedScrollHeight) / storedScrollHeight > 0.1) {
                return Math.round(percentage * maxScroll);
            }
            return null;
        },
        args: [percentage, storedScrollHeight]
    }, (results) => {
        callback(results[0].result);
    });
}

/**
 * Render the bookmark list in the popup
 */
function renderList(marks, pageKey) {
    const listDiv = document.getElementById("bookmarkList");
    listDiv.innerHTML = "";
    
    const count = marks[pageKey] ? Object.keys(marks[pageKey]).length : 0;
    document.getElementById("bookmarkCount").textContent = count;
    
    if (!marks[pageKey]) return;

    Object.entries(marks[pageKey])
        .sort((a, b) => a[1].percentage - b[1].percentage) // Sort by percentage for consistency
        .forEach(([num, data]) => {
            const div = document.createElement("div");
            div.className = "bookmark-item";
            
            const text = document.createElement("div");
            text.className = "bookmark-text";
            text.innerText = `${num} ${data.title || ""}`;
            
            text.onclick = () => {
                chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
                    const tabId = tabs[0].id;
                    if (data.scrollHeight && Math.abs(data.scrollHeight - data.scrollHeight) / data.scrollHeight > 0.1) {
                        // Recalculate position if scrollHeight has changed
                        percentageToPosition(data.percentage, data.scrollHeight, tabId, (yPosition) => {
                            const targetY = yPosition || data.position;
                            chrome.scripting.executeScript({
                                target: { tabId: tabId },
                                func: (yPosition) => {
                                    window.scrollTo({ top: yPosition, behavior: 'smooth' });
                                },
                                args: [targetY]
                            });
                        });
                    } else {
                        // Use stored position
                        chrome.scripting.executeScript({
                            target: { tabId: tabId },
                            func: (yPosition) => {
                                window.scrollTo({ top: yPosition, behavior: 'smooth' });
                            },
                            args: [data.position]
                        });
                    }
                });
            };

            const editBtn = document.createElement("button");
            editBtn.textContent = "✏";
            editBtn.title = "Edit bookmark title";
            editBtn.onclick = () => {
                const newTitle = prompt("Edit title (max 30 chars):", data.title || "");
                if (newTitle !== null) {
                    marks[pageKey][num].title = newTitle.substring(0, 30);
                    chrome.storage.local.set({ scrollkeeper_marks: marks }, () => {
                        renderList(marks, pageKey);
                        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
                            chrome.tabs.sendMessage(tabs[0].id, { action: "updatePageMarkers" });
                        });
                    });
                }
            };

            const delBtn = document.createElement("button");
            delBtn.textContent = "🗑";
            delBtn.title = "Delete bookmark";
            delBtn.onclick = () => {
                if (confirm("Are you sure you want to delete this bookmark?")) {
                    delete marks[pageKey][num];
                    chrome.storage.local.set({ scrollkeeper_marks: marks }, () => {
                        renderList(marks, pageKey);
                        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
                            chrome.tabs.sendMessage(tabs[0].id, { action: "updatePageMarkers" });
                        });
                    });
                }
            };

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
        chrome.storage.local.get(["scrollkeeper_marks"], result => {
            renderList(result.scrollkeeper_marks || {}, pageKey);
        });
    } else {
        document.getElementById("bookmarkCount").textContent = "0";
        document.getElementById("bookmarkList").innerHTML = "<div style='text-align: center; color: #999;'>Cannot load bookmarks for this page</div>";
    }
});