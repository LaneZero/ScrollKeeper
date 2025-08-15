(() => {
 const STORAGE_KEY = "scrollkeeper_marks";
 let lastScrollPosition = null;
 const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
 let activeTitle = null;
 let activeSlot = null;
 let titlesVisibleGlobally = false;

 /**
 * Check if the current key combination is for saving bookmarks
 */
 function isSaveKey(e) {
 return isMac ? e.altKey : e.metaKey;
 }
 
 /**
 * Check if the current key combination is for jumping to bookmarks
 */
 function isJumpKey(e) {
 return isMac ? (!e.altKey && !e.metaKey && !e.ctrlKey && !e.shiftKey) : (e.altKey && !e.metaKey && !e.ctrlKey && !e.shiftKey);
 }
 
 /**
 * Generate unique key for current page
 */
 function getPageKey() {
 return location.origin + location.pathname;
 }

 /**
 * Detect the type of website and scrolling behavior
 */
 function detectWebsiteType() {
 const hostname = window.location.hostname.toLowerCase();
 
 // SPA/Dynamic content sites
 const spaPatterns = [
 'chatgpt.com', 'chat.openai.com', 'claude.ai',
 'twitter.com', 'x.com', 'facebook.com', 'instagram.com',
 'reddit.com', 'discord.com', 'slack.com',
 'notion.so', 'figma.com', 'linear.app'
 ];
 
 // Traditional document sites
 const documentPatterns = [
 'wikipedia.org', 'github.com', 'stackoverflow.com',
 'medium.com', 'dev.to', 'news.ycombinator.com',
 'arxiv.org', 'scholar.google.com'
 ];
 
 const isSPA = spaPatterns.some(pattern => hostname.includes(pattern));
 const isDocument = documentPatterns.some(pattern => hostname.includes(pattern));
 
 // Additional heuristics
 const hasReactOrVue = document.querySelector('[data-reactroot], [data-v-], #__next, #__nuxt');
 const hasLargeScrollableDiv = Array.from(document.querySelectorAll('div')).some(div => {
 const style = getComputedStyle(div);
 return ['scroll', 'auto'].includes(style.overflowY) && div.scrollHeight > window.innerHeight;
 });
 
 if (isSPA || hasReactOrVue || hasLargeScrollableDiv) {
 return 'spa';
 } else if (isDocument) {
 return 'document';
 } else {
 // Auto-detect based on scroll behavior
 const windowScrollHeight = Math.max(
 document.documentElement.scrollHeight || 0,
 document.body.scrollHeight || 0
 );
 const windowClientHeight = window.innerHeight || document.documentElement.clientHeight || 0;
 
 return (windowScrollHeight > windowClientHeight + 100) ? 'document' : 'spa';
 }
 }

 /**
 * Get scroll information based on website type
 */
 function getScrollInfo() {
 const websiteType = detectWebsiteType();
 
 if (websiteType === 'document') {
 return getDocumentScrollInfo();
 } else {
 return getSPAScrollInfo();
 }
 }

 /**
 * Get scroll info for traditional document websites (like Wikipedia)
 */
 function getDocumentScrollInfo() {
 const scrollTop = window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0;
 const scrollHeight = Math.max(
 document.documentElement.scrollHeight || 0,
 document.body.scrollHeight || 0
 );
 const clientHeight = window.innerHeight || document.documentElement.clientHeight || 0;
 const maxScroll = Math.max(0, scrollHeight - clientHeight);
 
 return {
 type: 'document',
 scrollTop: Math.round(scrollTop),
 scrollHeight: scrollHeight,
 clientHeight: clientHeight,
 maxScroll: maxScroll,
 scrollPercentage: maxScroll > 0 ? scrollTop / maxScroll : 0,
 element: window,
 isWindow: true,
 scrollTo: (pos) => window.scrollTo({ top: pos, behavior: 'smooth' })
 };
 }

 /**
 * Get scroll info for SPA websites (like ChatGPT)
 */
 function getSPAScrollInfo() {
 // Find the main scrollable container
 let bestScrollable = null;
 let maxScrollDistance = 0;

 // Check window scroll first
 const windowScrollTop = window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0;
 const windowScrollHeight = Math.max(
 document.documentElement.scrollHeight || 0,
 document.body.scrollHeight || 0
 );
 const windowClientHeight = window.innerHeight || document.documentElement.clientHeight || 0;
 const windowMaxScroll = Math.max(0, windowScrollHeight - windowClientHeight);

 if (windowMaxScroll > 50) {
 bestScrollable = {
 element: window,
 scrollTop: windowScrollTop,
 scrollHeight: windowScrollHeight,
 clientHeight: windowClientHeight,
 maxScroll: windowMaxScroll,
 isWindow: true
 };
 maxScrollDistance = windowMaxScroll;
 }

 // Look for scrollable containers
 const selectors = [
 '[data-testid*="conversation"]', // ChatGPT
 '[role="main"]', 'main', '.main-content',
 '.chat-container', '.messages-container',
 '[class*="scroll"]', '[class*="overflow"]'
 ];

 for (let selector of selectors) {
 const elements = document.querySelectorAll(selector);
 for (let element of elements) {
 try {
 const style = getComputedStyle(element);
 const hasScrollY = ['scroll', 'auto'].includes(style.overflowY) || 
 (['scroll', 'auto'].includes(style.overflow) && style.overflowX !== 'scroll');
 
 if (hasScrollY && element.scrollHeight > element.clientHeight + 50) {
 const scrollDistance = element.scrollHeight - element.clientHeight;
 
 if (scrollDistance > maxScrollDistance || 
 (element.scrollTop > 10 && scrollDistance > maxScrollDistance * 0.5)) {
 
 bestScrollable = {
 element: element,
 scrollTop: element.scrollTop,
 scrollHeight: element.scrollHeight,
 clientHeight: element.clientHeight,
 maxScroll: scrollDistance,
 isWindow: false
 };
 maxScrollDistance = scrollDistance;
 }
 }
 } catch (e) {
 // Skip problematic elements
 }
 }
 }

 // Fallback to window if nothing found
 if (!bestScrollable) {
 bestScrollable = {
 element: window,
 scrollTop: windowScrollTop,
 scrollHeight: windowScrollHeight,
 clientHeight: windowClientHeight,
 maxScroll: windowMaxScroll,
 isWindow: true
 };
 }

 const scrollPercentage = bestScrollable.maxScroll > 0 ? 
 bestScrollable.scrollTop / bestScrollable.maxScroll : 0;

 return {
 type: 'spa',
 scrollTop: Math.round(bestScrollable.scrollTop),
 scrollHeight: bestScrollable.scrollHeight,
 clientHeight: bestScrollable.clientHeight,
 maxScroll: bestScrollable.maxScroll,
 scrollPercentage: scrollPercentage,
 element: bestScrollable.element,
 isWindow: bestScrollable.isWindow,
 scrollTo: (pos) => {
 if (bestScrollable.isWindow) {
 window.scrollTo({ top: pos, behavior: 'smooth' });
 } else {
 bestScrollable.element.scrollTo({ top: pos, behavior: 'smooth' });
 }
 }
 };
 }

/**
 * Calculate badge position based on scroll info and website type
 * Fixed: For dynamic sites, position badge at scroll start instead of end
 */
function calculateCurrentBadgePosition(scrollInfo) {
 if (scrollInfo.type === 'spa') {
 // For SPA sites (like ChatGPT), position badge at current scroll position
 // This prevents extending the scroll area when bookmarking at bottom
 return scrollInfo.scrollTop + 20; // 50px offset from current scroll position
 } else {
 // For document sites, use percentage mapping to full document height
 const documentHeight = Math.max(
 document.documentElement.scrollHeight || 0,
 document.body.scrollHeight || 0,
 window.innerHeight || 0
 );
 
 return Math.round(scrollInfo.scrollPercentage * documentHeight);
 }
}

 /**
 * Calculate badge position from stored bookmark data
 * Fixed: Consistent percentage-based positioning for all sites
 */
 function calculateBadgePosition(bookmarkData) {
 // Always use percentage mapping for consistent badge positioning
 const documentHeight = Math.max(
 document.documentElement.scrollHeight || 0,
 document.body.scrollHeight || 0,
 window.innerHeight || 0
 );
 
 if (bookmarkData.scrollPercentage !== undefined) {
 return Math.round(bookmarkData.scrollPercentage * documentHeight);
 }
 
 // For legacy bookmarks without percentage, calculate percentage from scroll position
 if (bookmarkData.scrollTop !== undefined && bookmarkData.maxScroll !== undefined && bookmarkData.maxScroll > 0) {
 const legacyPercentage = bookmarkData.scrollTop / bookmarkData.maxScroll;
 return Math.round(legacyPercentage * documentHeight);
 }
 
 // Final fallback - try to map old position to current document
 const fallbackPosition = bookmarkData.badgeY || bookmarkData.scrollTop || bookmarkData.position || bookmarkData.y || 0;
 return Math.min(fallbackPosition, documentHeight);
 }

 /**
 * Check for bookmark overlap with precise pixel-based detection
 * Fixed: Uses actual badge positions instead of percentage for more accurate detection
 */
 function checkBookmarkOverlap(marks, currentScrollInfo, currentBadgeY) {
 return Object.entries(marks).find(([_, data]) => {
 // Calculate the existing bookmark's badge position
 const existingBadgeY = calculateBadgePosition(data);
 
 // Use pixel-based tolerance instead of percentage
 // This is more intuitive and consistent across different page sizes
 const PIXEL_TOLERANCE = 80; // 80 pixels tolerance (about 2 lines of text)
 
 const pixelDiff = Math.abs(existingBadgeY - currentBadgeY);
 
 // Debug logging (remove in production)
 console.log(`ScrollKeeper: Checking overlap - Current badge: ${currentBadgeY}px, Existing badge: ${existingBadgeY}px, Diff: ${pixelDiff}px, Tolerance: ${PIXEL_TOLERANCE}px`);
 
 return pixelDiff <= PIXEL_TOLERANCE;
 });
 }

 /**
 * Load bookmarks from storage
 */
 function loadMarks() {
 return new Promise(resolve => {
 try {
 chrome.storage.local.get([STORAGE_KEY], result => {
 resolve(result[STORAGE_KEY] || {});
 });
 } catch (error) {
 console.log('Storage access error:', error);
 resolve({});
 }
 });
 }

 /**
 * Save bookmarks to storage
 */
 function saveMarks(marks) {
 return new Promise(resolve => {
 try {
 chrome.storage.local.set({ [STORAGE_KEY]: marks }, resolve);
 } catch (error) {
 console.log('Storage save error:', error);
 resolve();
 }
 });
 }

/**
 * Show visual feedback when saving
 * Fixed: Prevent unwanted scroll when showing marker
 */
/**
 * Show visual feedback when saving
 * Fixed: Show marker in viewport without affecting document flow
 */
function showMarker() {
 const marker = document.createElement("div");
 marker.className = "scrollkeeper-marker";
 
 // Show marker at a fixed position in viewport (no scroll jumping)
 marker.style.position = "fixed";
 marker.style.top = "50px"; // Fixed position from top of viewport
 marker.style.right = "20px";
 marker.style.zIndex = "999999";
 marker.style.pointerEvents = "none";
 
 // Add success animation
 marker.innerHTML = "✓";
 marker.style.color = "#4CAF50";
 marker.style.fontSize = "24px";
 marker.style.fontWeight = "bold";
 marker.style.background = "rgba(76, 175, 80, 0.1)";
 marker.style.padding = "8px";
 marker.style.borderRadius = "50%";
 marker.style.border = "2px solid #4CAF50";
 
 document.body.appendChild(marker);
 setTimeout(() => {
 if (marker && marker.parentNode) {
 marker.remove();
 }
 }, 1500);
}

 /**
 * Hide active title
 */
 function hideActiveTitle() {
 if (activeTitle) {
 activeTitle.style.opacity = '0';
 activeTitle.style.transform = 'translateX(-100%) scale(0.9)';
 setTimeout(() => {
 if (activeTitle && activeTitle.parentNode) activeTitle.remove();
 activeTitle = null;
 activeSlot = null;
 }, 200);
 }
 }

 /**
 * Toggle title display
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
 
 titleBox.style.position = "absolute";
 titleBox.style.top = (window.scrollY + rect.top) + "px";
 titleBox.style.left = (rect.left + window.scrollX - 8) + "px";
 titleBox.style.transform = "translateX(-100%) scale(0.9)";
 titleBox.style.opacity = "0";
 titleBox.style.zIndex = "999999";
 
 document.body.appendChild(titleBox);
 
 requestAnimationFrame(() => {
 titleBox.style.transform = "translateX(-100%) scale(1)";
 titleBox.style.opacity = "1";
 });
 
 activeTitle = titleBox;
 activeSlot = slot;
 }

 /**
 * Render all bookmark badges
 */
 function renderAllMarkers(pageMarks) {
 // Remove existing elements
 document.querySelectorAll(".scrollkeeper-badge, .scrollkeeper-line, .scrollkeeper-inline-title, .scrollkeeper-marker").forEach(e => e.remove());
 hideActiveTitle();

 if (!pageMarks || Object.keys(pageMarks).length === 0) return;

 // Calculate positions for all bookmarks and sort
 const bookmarksWithPositions = Object.entries(pageMarks)
 .map(([num, data]) => ({
 num: parseInt(num),
 data: data,
 badgeY: calculateBadgePosition(data)
 }))
 .sort((a, b) => a.badgeY - b.badgeY);

 let lastBadgeCenter = null;

 bookmarksWithPositions.forEach(({ num, data, badgeY }) => {
 const finalBadgeY = Math.max(0, badgeY);
 
 // Create badge
 const badge = document.createElement("div");
 badge.className = "scrollkeeper-badge";
 badge.dataset.slot = num;
 badge.style.position = "absolute";
 badge.style.top = `${finalBadgeY}px`;
 badge.style.right = "25px";
 badge.style.zIndex = "9999";
 badge.innerHTML = `<span class="badge-number">${num}</span>`;
 
 badge.addEventListener("click", () => toggleTitle(badge, data, num));
 document.body.appendChild(badge);

 // Show title if globally visible
 if (titlesVisibleGlobally && data.title) {
 const titleBox = document.createElement("div");
 titleBox.className = "scrollkeeper-inline-title scrollkeeper-title-visible";
 titleBox.innerText = data.title;
 titleBox.style.position = "absolute";
 titleBox.style.top = `${finalBadgeY}px`;
 titleBox.style.right = "65px";
 titleBox.style.zIndex = "999999";
 document.body.appendChild(titleBox);
 }

 // Draw connecting lines
 const badgeCenter = finalBadgeY + 18;
 if (lastBadgeCenter !== null && badgeCenter > lastBadgeCenter + 5) {
 const line = document.createElement("div");
 line.className = "scrollkeeper-line";
 line.style.position = "absolute";
 line.style.top = `${lastBadgeCenter}px`;
 line.style.right = "43px";
 line.style.height = (badgeCenter - lastBadgeCenter) + "px";
 line.style.zIndex = "9998";
 document.body.appendChild(line);
 }
 lastBadgeCenter = badgeCenter;
 });
 }

 /**
 * Save bookmark at current position
 */
 function saveBookmark(slot) {
 loadMarks().then(marks => {
 const scrollInfo = getScrollInfo();
 const badgeY = calculateCurrentBadgePosition(scrollInfo);
 const pageKey = getPageKey();
 if (!marks[pageKey]) marks[pageKey] = {};

 // Check for overlapping bookmarks
 const overlap = checkBookmarkOverlap(marks[pageKey], scrollInfo, badgeY);
 
 if (overlap) {
 alert("A bookmark already exists near this position.");
 return;
 }

 // Get title
 let title = prompt("Enter a title for this bookmark (optional, max 30 chars):", "");
 if (title) title = title.substring(0, 30);

 // Save bookmark data with website type
 marks[pageKey][slot] = {
 type: scrollInfo.type,
 scrollTop: scrollInfo.scrollTop,
 scrollPercentage: scrollInfo.scrollPercentage,
 maxScroll: scrollInfo.maxScroll,
 scrollHeight: scrollInfo.scrollHeight,
 clientHeight: scrollInfo.clientHeight,
 badgeY: badgeY,
 title: title || "",
 timestamp: Date.now(),
 // Backward compatibility
 position: scrollInfo.scrollTop,
 y: scrollInfo.scrollTop
 };
 
 saveMarks(marks).then(() => {
 renderAllMarkers(marks[pageKey]);
 showMarker();
 });
 });
 }

 /**
 * Jump to bookmark position
 */
 function jumpToBookmark(bookmarkData) {
 const currentScrollInfo = getScrollInfo();
 
 let targetScrollTop;
 
 if (bookmarkData.type === 'document' || currentScrollInfo.type === 'document') {
 // For document sites, use direct scroll position
 targetScrollTop = bookmarkData.scrollTop || bookmarkData.position || bookmarkData.y || 0;
 } else {
 // For SPA sites, calculate from percentage
 if (bookmarkData.scrollPercentage !== undefined) {
 targetScrollTop = Math.round(bookmarkData.scrollPercentage * currentScrollInfo.maxScroll);
 } else {
 targetScrollTop = bookmarkData.scrollTop || bookmarkData.position || bookmarkData.y || 0;
 }
 }
 
 // Ensure target is within bounds
 targetScrollTop = Math.min(Math.max(0, targetScrollTop), currentScrollInfo.maxScroll);
 
 // Perform scroll
 currentScrollInfo.scrollTo(targetScrollTop);
 }

 /**
 * Handle keyboard shortcuts
 */
 function handleKey(e) {
 const numKey = parseInt(e.key, 10);

 // Toggle titles
 if (e.ctrlKey && e.altKey && e.shiftKey && e.key.toLowerCase() === "q") {
 e.preventDefault();
 e.stopPropagation();
 titlesVisibleGlobally = !titlesVisibleGlobally;
 
 const feedback = document.createElement("div");
 feedback.className = "scrollkeeper-feedback";
 feedback.textContent = titlesVisibleGlobally ? "All titles visible" : "All titles hidden";
 document.body.appendChild(feedback);
 setTimeout(() => feedback.remove(), 2000);
 
 loadMarks().then(marks => {
 const pageKey = getPageKey();
 if (marks[pageKey]) {
 renderAllMarkers(marks[pageKey]);
 }
 });
 return;
 }

 // Handle number keys
 if (!isNaN(numKey) && numKey >= 1 && numKey <= 9) {
 if (isSaveKey(e)) {
 e.preventDefault();
 e.stopPropagation();
 saveBookmark(numKey);
 } else if (isJumpKey(e)) {
 e.preventDefault();
 e.stopPropagation();
 loadMarks().then(marks => {
 const pageKey = getPageKey();
 if (marks[pageKey] && marks[pageKey][numKey]) {
 lastScrollPosition = getScrollInfo();
 jumpToBookmark(marks[pageKey][numKey]);
 }
 });
 }
 } 
 else if (numKey === 0 && isSaveKey(e)) {
 e.preventDefault();
 e.stopPropagation();
 if (lastScrollPosition) {
 jumpToBookmark(lastScrollPosition);
 }
 }
 }

 /**
 * Handle context menu
 */
 document.addEventListener('ScrollKeeperContextMark', () => {
 loadMarks().then(marks => {
 const pageKey = getPageKey();
 if (!marks[pageKey]) marks[pageKey] = {};
 
 let slot = 1;
 while (slot <= 9 && marks[pageKey][slot] !== undefined) {
 slot++;
 }
 
 if (slot <= 9) {
 saveBookmark(slot);
 } else {
 alert("Maximum 9 bookmarks per page reached.");
 }
 });
 });

 /**
 * Handle messages from popup
 */
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
 if (msg.action === "updatePageMarkers") {
 const pageKey = getPageKey();
 loadMarks().then(marks => {
 if (!marks[pageKey] || !marks[pageKey][activeSlot]) {
 hideActiveTitle();
 }
 if (marks[pageKey]) {
 renderAllMarkers(marks[pageKey]);
 } else {
 document.querySelectorAll(".scrollkeeper-badge, .scrollkeeper-line, .scrollkeeper-inline-title").forEach(e => e.remove());
 }
 sendResponse({ success: true });
 });
 } else if (msg.action === "jumpToBookmark") {
 // Handle jump to bookmark from popup
 if (msg.bookmarkData) {
 lastScrollPosition = getScrollInfo();
 jumpToBookmark(msg.bookmarkData);
 sendResponse({ success: true });
 } else {
 sendResponse({ success: false, error: "No bookmark data provided" });
 }
 } else if (msg.action === "toggleVisibility") {
 // Toggle bookmark visibility
 const pageKey = getPageKey();
 loadMarks().then(marks => {
 if (marks[pageKey]) {
 renderAllMarkers(marks[pageKey]);
 }
 sendResponse({ success: true });
 });
 }
 
 return true; // Keep message channel open for async response
});

 // Event listeners
 window.addEventListener("keydown", handleKey, true);

 window.addEventListener("resize", () => {
 const pageKey = getPageKey();
 loadMarks().then(marks => {
 if (marks[pageKey]) {
 setTimeout(() => renderAllMarkers(marks[pageKey]), 100);
 }
 });
 });

 // Initialize
 function initialize() {
 const pageKey = getPageKey();
 loadMarks().then(marks => {
 if (marks[pageKey]) {
 renderAllMarkers(marks[pageKey]);
 }
 });
 }

 // Wait for page to be ready
 if (document.readyState === 'loading') {
 document.addEventListener('DOMContentLoaded', () => setTimeout(initialize, 1000));
 } else {
 setTimeout(initialize, 1000);
 }

})();
