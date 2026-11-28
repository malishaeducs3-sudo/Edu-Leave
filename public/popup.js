const CUSTOM_URL_KEY = 'edu_leave_custom_portal_url';
const DEFAULT_HOSTED_URL =
  'https://ais-pre-3rw6dglehkin3sniub66qn-500754499851.asia-east1.run.app';

async function resolvePortalUrl() {
  const savedUrl = localStorage.getItem(CUSTOM_URL_KEY);
  if (savedUrl && savedUrl.trim()) {
    return savedUrl.trim();
  }

  if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.getURL) {
    const localIndexUrl = chrome.runtime.getURL('index.html');
    try {
      const res = await fetch(localIndexUrl, { method: 'HEAD' });
      if (res.ok) {
        return localIndexUrl;
      }
    } catch {
      // Fallback to hosted portal URL when loaded directly from public/
    }
  }

  return DEFAULT_HOSTED_URL;
}

async function openLeavePortal(role) {
  let targetUrl = await resolvePortalUrl();
  if (role) {
    const separator = targetUrl.includes('?') ? '&' : '?';
    targetUrl = `${targetUrl}${separator}role=${encodeURIComponent(role)}`;
  }

  if (typeof chrome !== 'undefined' && chrome.tabs && chrome.tabs.create) {
    chrome.tabs.create({ url: targetUrl });
    window.close();
  } else {
    window.open(targetUrl, '_blank', 'noopener,noreferrer');
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const openBtn = document.getElementById('open-portal-btn');
  const urlInput = document.getElementById('custom-url-input');
  const saveBtn = document.getElementById('save-url-btn');
  const resetBtn = document.getElementById('reset-url-btn');
  const statusMsg = document.getElementById('status-msg');
  const roleButtons = document.querySelectorAll('.role-btn');

  if (urlInput) {
    urlInput.value = localStorage.getItem(CUSTOM_URL_KEY) || '';
  }

  if (openBtn) {
    openBtn.addEventListener('click', () => {
      void openLeavePortal();
    });
  }

  roleButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const role = btn.getAttribute('data-role');
      void openLeavePortal(role || undefined);
    });
  });

  if (saveBtn && urlInput && statusMsg) {
    saveBtn.addEventListener('click', () => {
      const val = urlInput.value.trim();
      if (!val) {
        localStorage.removeItem(CUSTOM_URL_KEY);
        statusMsg.style.color = '#15803D';
        statusMsg.textContent = 'Using default portal.';
        return;
      }
      try {
        const parsed = new URL(val);
        if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
          throw new Error('Invalid protocol');
        }
        localStorage.setItem(CUSTOM_URL_KEY, parsed.toString());
        statusMsg.style.color = '#15803D';
        statusMsg.textContent = 'Custom portal URL saved.';
      } catch {
        statusMsg.style.color = '#B91C1C';
        statusMsg.textContent = 'Please enter a valid http/https URL.';
      }
    });
  }

  if (resetBtn && urlInput && statusMsg) {
    resetBtn.addEventListener('click', () => {
      localStorage.removeItem(CUSTOM_URL_KEY);
      urlInput.value = '';
      statusMsg.style.color = '#15803D';
      statusMsg.textContent = 'Switched back to default portal.';
    });
  }
});
