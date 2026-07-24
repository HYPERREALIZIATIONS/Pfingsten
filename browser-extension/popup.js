document.getElementById('send').addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const url = encodeURIComponent(tab.url);
  const deepLink = `pfingsten://url=${url}`;
  window.open(deepLink, '_blank');
  document.getElementById('status').textContent = 'Sent!';
});

document.getElementById('copy').addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  await navigator.clipboard.writeText(tab.url);
  document.getElementById('status').textContent = 'Copied!';
});

chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
  document.getElementById('url').textContent = tabs[0]?.url || '';
});
