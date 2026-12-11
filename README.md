# grok

浏览器里的桌面机器人。用一句话描述外形，点它会说一句符合性格的话。数据写在本机的 SQLite 文件 `data/pet.sqlite` 里。

```bash
npm install
npm run dev
```

页面在 http://127.0.0.1:5173 ，服务在 http://127.0.0.1:3001 。

```bash
npm test
npm run build
npm start
```

`npm start` 在 3001 同时提供构建好的页面和接口。
