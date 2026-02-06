(async () => {
  try {
    const payload = { name: 'Local Test', email: 'local@example.com', phone: '+2347012345678', service: 'Haircut', date: '2026-01-01T10:00:00.000Z' };
    const post = await fetch('http://127.0.0.1:5000/api/booking', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    console.log('POST status', post.status);
    try { console.log('POST body', await post.json()); } catch (e) { console.log('POST body (non-json):', await post.text()); }

    const get = await fetch('http://127.0.0.1:5000/api/booking');
    console.log('GET status', get.status);
    try { console.log('GET body', await get.json()); } catch (e) { console.log('GET body (non-json):', await get.text()); }
  } catch (err) {
    console.error('Request error:', err);
    process.exit(1);
  }
})();