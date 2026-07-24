chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: 'send-to-pfingsten',
    title: 'Send to Pfingsten',
    contexts: ['link', 'video', 'audio', 'page'],
  });
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  const url = encodeURIComponent(info.linkUrl || info.pageUrl || tab.url);
  if (!url) return;
  window.open(`pfingsten://url=${url}`, '_blank');
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.url) {
    chrome.tabs.sendMessage(tabId, { type: 'PAGE_LOADED', url: tab.url }).catch(() => {});
  }
});
