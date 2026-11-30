const https = require('https');

module.exports = function initSubsiteAndUpstash(app, io) {
    const UPSTASH_URL = (process.env.UPSTASH_REDIS_REST_URL || '').replace(/^["']|["']$/g, '').trim();
    const UPSTASH_TOKEN = (process.env.UPSTASH_REDIS_REST_TOKEN || '').replace(/^["']|["']$/g, '').trim();

    function runUpstash(cmdArray) {
        return new Promise((resolve) => {
            if (!UPSTASH_URL || !UPSTASH_TOKEN) return resolve(null);
            try {
                const u = new URL(UPSTASH_URL);
                const body = JSON.stringify(cmdArray);
                const req = https.request({
                    hostname: u.hostname,
                    path: u.pathname && u.pathname !== '' ? u.pathname : '/',
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${UPSTASH_TOKEN}`,
                        'Content-Type': 'application/json',
                        'Content-Length': Buffer.byteLength(body)
                    }
                }, (res) => {
                    let raw = '';
                    res.on('data', c => raw += c);
                    res.on('end', () => {
                        try { resolve(JSON.parse(raw).result ?? null); } catch (e) { resolve(null); }
                    });
                });
                req.on('error', () => resolve(null));
                req.write(body);
                req.end();
            } catch (e) { resolve(null); }
        });
    }

    if (UPSTASH_URL && UPSTASH_TOKEN) {
        runUpstash(['PING']).then(r => console.log(r === 'PONG' ? '☁️✅ Upstash Connected!' : '⚠️ Upstash Check Failed'));
    }

    const SUBSITE_BANNER_UI = `
    <div id="sammuSubsiteBanner" style="background:linear-gradient(90deg,#1e1b4b,#4c0519,#0f172a);border:1.5px solid #facc15;border-radius:14px;padding:9px 12px;margin:8px auto;max-width:420px;color:#fff;display:flex;align-items:center;justify-content:space-between;gap:8px;box-shadow:0 4px 18px rgba(250,204,21,0.35);position:relative;z-index:9999;">
      <div style="text-align:left;">
        <div style="font-size:10px;font-weight:900;color:#fde047;">🕹️ ENDLESS ARCADE • DAILY SPIN • CREATOR ADS</div>
        <div style="font-size:12px;font-weight:800;color:#f8fafc;">Win Coins, Climb Top 10 & Feature Your Channel!</div>
      </div>
      <a href="https://web.app" target="_blank" rel="noopener noreferrer" style="background:linear-gradient(90deg,#f59e0b,#ec4899);color:#fff;text-decoration:none;padding:7px 12px;border-radius:10px;font-size:11px;font-weight:900;white-space:nowrap;">🚀 Open Portal ↗</a>
    </div>`;

    app.use((req, res, next) => {
        const origSend = res.send;
        res.send = function(body) {
            if (typeof body === 'string' && body.includes('</body>') && !body.includes('sammuSubsiteBanner')) {
                body = body.replace(/<body[^>]*>/i, (match) => match + '\n' + SUBSITE_BANNER_UI);
            }
            return origSend.call(this, body);
        };
        next();
    });
};
