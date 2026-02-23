const express = require('express');
const axios = require('axios');
const https = require('https'); // نحتاجه للتعامل مع الـ Agent
const app = express();

// DigitalOcean يرسل المنفذ عبر environment variable
// إذا لم يجده سيستخدم 8080 وهو المنفذ الافتراضي هناك
const PORT = process.env.PORT || 8080;
const SECRET_KEY = process.env.SECRET_KEY || "Toyota2026Secure";

// صفحة رئيسية للتأكد أن التطبيق يعمل (Health Check)
app.get('/', (req, res) => {
    res.send('Proxy is Running! Send request to /download');
});

app.get('/download', async (req, res) => {
    try {
        const fileUrl = req.query.url;
        const authKey = req.headers['x-auth-key'];

        // تحقق بسيط من المفتاح (اختياري، يمكنك حذفه للتجربة)
        if (SECRET_KEY && authKey !== SECRET_KEY) {
            return res.status(403).send("Forbidden");
        }

        if (!fileUrl) {
            return res.status(400).send("No URL provided");
        }

        console.log(`Downloading: ${fileUrl}`);

        // إعداد axios لتجاهل مشاكل SSL في المصدر (Gmail/Edicom)
        const agent = new https.Agent({  
            rejectUnauthorized: false
        });

        const response = await axios({
            method: 'get',
            url: fileUrl,
            responseType: 'stream',
            httpsAgent: agent
        });

        // نسخ نوع الملف (PDF)
        res.setHeader('Content-Type', response.headers['content-type'] || 'application/pdf');
        
        // إرسال الملف
        response.data.pipe(res);

    } catch (error) {
        console.error("Proxy Error:", error.message);
        res.status(500).send("Proxy Error: " + error.message);
    }
});

// الاستماع على جميع الواجهات 0.0.0.0 ضروري جداً للحاويات
app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on port ${PORT}`);
});
