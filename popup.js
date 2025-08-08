function getPageKey(url) {
    try {
        const u = new URL(url);
        return u.origin + u.pathname;
    } catch {
        return null;
    }
}

function renderList(marks, pageKey) {
    const listDiv = document.getElementById("bookmarkList");
    listDiv.innerHTML = "";
    const count = marks[pageKey] ? Object.keys(marks[pageKey]).length : 0;
    document.getElementById("bookmarkCount").textContent = count;
    if (!marks[pageKey]) return;

    Object.entries(marks[pageKey])
        .sort((a, b) => a[1].y - b[1].y)
        .forEach(([num, data]) => {
            const div = document.createElement("div");
            div.className = "bookmark-item";
            const text = document.createElement("div");
            text.className = "bookmark-text";
            text.innerText = `${num} ${data.title || ""}`;
            text.onclick = () => {
                chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
                    chrome.scripting.executeScript({
                        target: { tabId: tabs[0].id },
                        func: (y) => window.scrollTo({ top: y, behavior: 'smooth' }),
                        args: [data.y]
                    });
                });
            };

            const editBtn = document.createElement("button");
            editBtn.textContent = "✏";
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
            delBtn.onclick = () => {
                delete marks[pageKey][num];
                chrome.storage.local.set({ scrollkeeper_marks: marks }, () => {
                    renderList(marks, pageKey);
                    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
                        chrome.tabs.sendMessage(tabs[0].id, { action: "updatePageMarkers" });
                    });
                });
            };

            div.appendChild(text);
            div.appendChild(editBtn);
            div.appendChild(delBtn);
            listDiv.appendChild(div);
        });
}

chrome.tabs.query({ active: true, currentWindow: true }, function(tabs) {
    const pageKey = getPageKey(tabs[0].url);
    chrome.storage.local.get(["scrollkeeper_marks"], result => {
        renderList(result.scrollkeeper_marks || {}, pageKey);
    });
});