function getTelegramEndpointUrl_() {
  if (typeof GAS_URL !== 'undefined' && GAS_URL) {
    return String(GAS_URL).trim();
  }
  if (typeof CONFIG !== 'undefined' && CONFIG && CONFIG.GAS_URL) {
    return String(CONFIG.GAS_URL).trim();
  }
  return '';
}

async function postTelegramProxy_(payload) {
  const endpointUrl = getTelegramEndpointUrl_();
  if (!endpointUrl) {
    console.warn('GAS_URL belum tersedia untuk mengirim notifikasi Telegram.');
    return null;
  }

  const res = await fetch(endpointUrl, {
    method: 'POST',
    body: JSON.stringify(payload)
  });

  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch (_) {
    return { status: res.ok ? 'success' : 'error', raw: text };
  }
}

async function kirimTelegram(namaPemain, jadwalInfo, totalTagihan) {
  try {
    const data = await postTelegramProxy_({
      action: 'kirim_telegram_mabar',
      namaPemain,
      jadwalInfo,
      totalTagihan
    });
    if (!data) return;
    if (data.status !== 'success') {
      console.error('Telegram Mabar proxy error:', data);
    }
  } catch (error) {
    console.error('Gagal mengirim notifikasi Telegram mabar:', error);
  }
}

async function kirimTelegramJualan(namaPemesan, namaLapak, jadwalInfo, detailPesanan, totalTagihan) {
  try {
    const data = await postTelegramProxy_({
      action: 'kirim_telegram_jualan',
      namaPemesan,
      namaLapak,
      jadwalInfo,
      detailPesanan,
      totalTagihan
    });
    if (!data) return;
    if (data.status !== 'success') {
      console.error('Telegram Jualan proxy error:', data);
    }
  } catch (error) {
    console.error('Gagal mengirim notifikasi Telegram jualan:', error);
  }
}