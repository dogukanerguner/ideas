// Tell Bing, Yandex, Seznam, Naver (and through Bing: ChatGPT search, Copilot) that pages changed. https://www.indexnow.org
//   node scripts/indexnow.mjs /trending /tr/trending /r/owner/name ...
const KEY = "9f247537681c1608041aebbd033bf0ea";
const HOST = "airepo.store";
const paths = process.argv.slice(2);
if (!paths.length) process.exit(0);
const urlList = [...new Set(paths)].slice(0, 10000).map((p) => `https://${HOST}${p.startsWith("/") ? p : "/" + p}`);
const res = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify({ host: HOST, key: KEY, keyLocation: `https://${HOST}/${KEY}.txt`, urlList }),
});
console.log("indexnow", res.status, urlList.length, "urls");
