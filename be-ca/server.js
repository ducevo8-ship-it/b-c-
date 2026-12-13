// Chạy riêng: npm install && npm start. Hoặc chép cả thư mục này vào public/be-ca của server cũ (không cần server.js này).
const express = require('express'), app = express();
app.use(express.static(__dirname));
app.get('/health', (q, r) => r.send('ok'));
app.listen(process.env.PORT || 3000, () => console.log('Bè Cá chạy ở cổng ' + (process.env.PORT || 3000)));
