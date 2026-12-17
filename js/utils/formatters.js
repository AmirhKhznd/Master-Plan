(function (root) {
  'use strict';

  function escapeHtml(value) {
    if (value === null || value === undefined) return '';
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatNumber(value, decimals) {
    if (value === null || value === undefined || Number.isNaN(value) || !Number.isFinite(value)) {
      return '—';
    }
    var dec = typeof decimals === 'number' ? decimals : 0;
    return Number(value).toLocaleString('fa-IR', {
      minimumFractionDigits: dec,
      maximumFractionDigits: dec,
    });
  }

  function formatCurrencyToman(value) {
    if (value === null || value === undefined || Number.isNaN(value) || !Number.isFinite(value)) {
      return '—';
    }
    return formatNumber(Math.round(value)) + ' تومان';
  }

  function formatMillionsToman(value) {
    if (value === null || value === undefined || Number.isNaN(value) || !Number.isFinite(value)) {
      return '—';
    }
    var m = value / 1000000;
    return formatNumber(m, 1) + ' م.ت';
  }

  function formatBillionsToman(value) {
    if (value === null || value === undefined || Number.isNaN(value) || !Number.isFinite(value)) {
      return '—';
    }
    var b = value / 1000000000;
    return formatNumber(b, 2) + ' میلیارد تومان';
  }

  function downloadTextFile(filename, content, mimeType) {
    if (typeof document === 'undefined') return;
    var blob = new Blob([content], { type: mimeType || 'text/plain;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  var api = {
    escapeHtml: escapeHtml,
    formatNumber: formatNumber,
    formatCurrencyToman: formatCurrencyToman,
    formatMillionsToman: formatMillionsToman,
    formatBillionsToman: formatBillionsToman,
    downloadTextFile: downloadTextFile,
  };

  root.MP = root.MP || {};
  Object.assign(root.MP, api);
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
