chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'PAGE_LOADED') {
    const videos = document.querySelectorAll('video');
    if (videos.length > 0) {
      chrome.runtime.sendMessage({ type: 'VIDEO_FOUND', url: message.url }).catch(() => {});
    }
  }
  return false;
});
