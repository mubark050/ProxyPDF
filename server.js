const express = require('express');
const axios = require('axios');
const app = express();
const PORT = process.env.PORT || 3000;

// كود سري بسيط للحماية حتى لا يستخدم أحد غيرك السيرفر
const SECRET_KEY = process.env.SECRET_KEY || "MySuperSecretKey123";

app.get('/download', async (req, res) => {
    try {
        const fileUrl = req.query.url;
        const authKey = req.headers['x-auth-key'];

        // 1. تحقق من الحماية
        if (authKey !== SECRET_KEY) {
            return res.status(403).send("Forbidden: Invalid Key");
        }

        if (!fileUrl) {
            return res.status(400).send("Missing 'url' parameter");
        }

        // 2. التحميل من المصدر (باستخدام سيرفر حديث يدعم TLS 1.3)
        const response = await axios({
            method: 'get',
            url: fileUrl,
            responseType: 'stream', // مهم جداً للتعامل مع الملفات
            // هذا السطر يتجاهل أخطاء الشهادات إذا كانت موجودة في المصدر
            httpsAgent: new (require('https').Agent)({ rejectUnauthorized: false })
        });

        // 3. تمرير نوع الملف (PDF) إلى سيرفرك القديم
        res.setHeader('Content-Type', response.headers['content-type']);
        
        // 4. إرسال البيانات (Stream) مباشرة لسيرفرك
        response.data.pipe(res);

    } catch (error) {
        console.error("Error:", error.message);
        res.status(500).send("Proxy Error: " + error.message);
    }
});

app.listen(PORT, () => console.log(`Proxy running on port ${PORT}`));