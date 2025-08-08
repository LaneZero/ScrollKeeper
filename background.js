chrome.runtime.onInstalled.addListener(() => {
    console.log("ScrollKeeper installed.");

    // Right-click on page → Mark scroll position
    chrome.contextMenus.create({
        id: "markScroll",
        title: "Mark this scroll position",
        contexts: ["page"]
    });

    // Right-click on extension icon → About
    chrome.contextMenus.create({
        id: "devInfo",
        title: "About ScrollKeeper",
        contexts: ["action"]
    });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
    if (info.menuItemId === "markScroll") {
        chrome.scripting.executeScript({
            target: { tabId: tab.id },
            func: () => {
                document.dispatchEvent(new CustomEvent('ScrollKeeperContextMark'));
            }
        });
    }
    else if (info.menuItemId === "devInfo") {
        chrome.tabs.create({
            url: chrome.runtime.getURL("about.html")
        });
    }
});