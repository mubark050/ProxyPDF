const express = require('express');
const axios = require('axios');
const https = require('https');

const app = express();
const PORT = process.env.PORT || 8080;
const SECRET_KEY = process.env.SECRET_KEY || "Toyota2026Secure";

// Agent (يفضل تخليه true لاحقاً بعد ضبط TLS)
const agent = new https.Agent({ rejectUnauthorized: false });

app.get('/', (req, res) => res.send('Proxy is Running!'));

app.get('/download', async (req, res) => {
  try {
    const fileUrl = req.query.url;
    const authKey = req.headers['x-auth-key'];

    if (SECRET_KEY && authKey !== SECRET_KEY) return res.status(403).send("Forbidden");
    if (!fileUrl) return res.status(400).send("No URL provided");

    // ✅ Cookie jar بسيط: نجمع set-cookie ونرسلها بالطلبات التالية
    let cookieHeader = "";

    const instance = axios.create({
      httpsAgent: agent,
      maxRedirects: 10,
      timeout: 120000,
      validateStatus: s => s >= 200 && s < 400
    });

    // Interceptor لحفظ الكوكيز
    instance.interceptors.response.use((response) => {
      const setCookie = response.headers['set-cookie'];
      if (setCookie && setCookie.length) {
        // خذ أول جزء من كل Cookie "name=value"
        const c = setCookie.map(x => x.split(';')[0]).join('; ');
        cookieHeader = cookieHeader ? (cookieHeader + "; " + c) : c;
      }
      return response;
    });

    // request interceptor لإرسال الكوكيز
    instance.interceptors.request.use((config) => {
      config.headers = config.headers || {};
      config.headers['User-Agent'] = 'Mozilla/5.0';
      config.headers['Accept'] = 'application/pdf,text/html;q=0.9,*/*;q=0.8';
      if (cookieHeader) config.headers['Cookie'] = cookieHeader;
      return config;
    });

    // ✅ حمل Stream مباشرة (يتابع redirects ويحفظ cookies)
    const resp = await instance.get(fileUrl, { responseType: 'stream' });

    const ct = (resp.headers['content-type'] || '').toLowerCase();

    // لو رجع PDF
    if (ct.includes('application/pdf')) {
      res.setHeader('Content-Type', 'application/pdf');
      return resp.data.pipe(res);
    }

    // لو رجع شيء ثاني (HTML غالباً) رجّع جزء للتشخيص
    res.setHeader('Content-Type', resp.headers['content-type'] || 'text/plain; charset=utf-8');
    resp.data.pipe(res);

  } catch (e) {
    console.error("Proxy Error:", e.message);
    res.status(500).send("Proxy Error: " + e.message);
  }
});

app.listen(PORT, '0.0.0.0', () => console.log(`Server running on port ${PORT}`));
