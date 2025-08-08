function getPageKey(url) {
    try {
        const u = new URL(url);
        return u.origin + u.pathname;
    } catch {
        return null;
    }
}

chrome.tabs.query({ active: true, currentWindow: true }, function(tabs) {
    const tab = tabs[0];
    const pageKey = getPageKey(tab.url);
    chrome.storage.local.get(["scrollkeeper_marks"], result => {
        const marks = result.scrollkeeper_marks || {};
        const count = marks[pageKey] ? Object.keys(marks[pageKey]).length : 0;
        document.getElementById("bookmarkCount").textContent = count;
    });
});