const STORAGE_KEY = "scrollkeeper_marks";

/**
 * Get current page key (origin + pathname)
 */
function getPageKey() {
 return new Promise((resolve) => {
 chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
 if (tabs[0]) {
 const url = new URL(tabs[0].url);
 resolve(url.origin + url.pathname);
 } else {
 resolve('');
 }
 });
 });
}

/**
 * Load all bookmarks from storage
 */
function loadMarks() {
 return new Promise(resolve => {
 chrome.storage.local.get([STORAGE_KEY], result => {
 resolve(result[STORAGE_KEY] || {});
 });
 });
}

/**
 * Save bookmarks to storage
 */
function saveMarks(marks) {
 return new Promise(resolve => {
 chrome.storage.local.set({ [STORAGE_KEY]: marks }, resolve);
 });
}

/**
 * Jump to bookmark by sending message to content script
 */
function jumpToBookmark(bookmarkData) {
 chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
 if (tabs[0]) {
 chrome.tabs.sendMessage(tabs[0].id, {
 action: 'jumpToBookmark',
 bookmarkData: bookmarkData
 }, (response) => {
 if (chrome.runtime.lastError) {
 console.log('Error sending message to content script:', chrome.runtime.lastError);
 }
 });
 }
 });
}

/**
 * Delete a bookmark
 */
function deleteBookmark(pageKey, slot) {
 loadMarks().then(marks => {
 if (marks[pageKey] && marks[pageKey][slot]) {
 delete marks[pageKey][slot];
 
 if (Object.keys(marks[pageKey]).length === 0) {
 delete marks[pageKey];
 }
 
 saveMarks(marks).then(() => {
 renderBookmarks();
 updateContentScript();
 });
 }
 });
}

/**
 * Edit bookmark title
 */
function editBookmark(pageKey, slot, currentTitle) {
 const newTitle = prompt("Edit bookmark title (max 30 chars):", currentTitle || "");
 if (newTitle !== null) {
 const trimmedTitle = newTitle.substring(0, 30);
 
 loadMarks().then(marks => {
 if (marks[pageKey] && marks[pageKey][slot]) {
 marks[pageKey][slot].title = trimmedTitle;
 saveMarks(marks).then(() => {
 renderBookmarks();
 updateContentScript();
 });
 }
 });
 }
}

/**
 * Update content script markers
 */
function updateContentScript() {
 chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
 if (tabs[0]) {
 chrome.tabs.sendMessage(tabs[0].id, { action: 'updatePageMarkers' });
 }
 });
}

/**
 * Render bookmarks in popup
 */
function renderBookmarks() {
 const listDiv = document.getElementById("bookmarkList");
 const countDiv = document.getElementById("bookmarkCount");
 
 getPageKey().then(pageKey => {
 loadMarks().then(marks => {
 const pageMarks = marks[pageKey] || {};
 const bookmarkCount = Object.keys(pageMarks).length;
 
 // Update count display
 countDiv.textContent = bookmarkCount;
 
 // Clear list
 listDiv.innerHTML = "";
 
 if (bookmarkCount === 0) {
 listDiv.innerHTML = "<div style='text-align: center; color: #999; padding: 20px;'>No bookmarks for this page<br><small>Use Alt+Number (1-9) to save bookmarks</small></div>";
 return;
 }
 
 // Sort bookmarks by scroll percentage for proper order
 const sortedBookmarks = Object.entries(pageMarks)
 .sort(([,a], [,b]) => {
 const aPercent = a.scrollPercentage || 0;
 const bPercent = b.scrollPercentage || 0;
 return aPercent - bPercent;
 });
 
 // Render each bookmark
 sortedBookmarks.forEach(([slot, data]) => {
 const div = document.createElement("div");
 div.className = "bookmark-item";
 
 // Create clickable text element
 const text = document.createElement("div");
 text.className = "bookmark-text";
 text.innerText = `${slot} ${data.title || ""}`;
 
 // Jump to bookmark on click
 text.onclick = () => jumpToBookmark(data);

 // Create edit button
 const editBtn = document.createElement("button");
 editBtn.textContent = "✏";
 editBtn.title = "Edit bookmark title";
 editBtn.onclick = (e) => {
 e.stopPropagation();
 editBookmark(pageKey, slot, data.title);
 };

 // Create delete button
 const delBtn = document.createElement("button");
 delBtn.textContent = "🗑";
 delBtn.title = "Delete bookmark";
 delBtn.onclick = (e) => {
 e.stopPropagation();
 if (confirm("Are you sure you want to delete this bookmark?")) {
 deleteBookmark(pageKey, slot);
 }
 };

 // Assemble the bookmark item
 div.appendChild(text);
 div.appendChild(editBtn);
 div.appendChild(delBtn);
 listDiv.appendChild(div);
 });
 });
 });
}

// Initialize popup
document.addEventListener('DOMContentLoaded', () => {
 renderBookmarks();
});