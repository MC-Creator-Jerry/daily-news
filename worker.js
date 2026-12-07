var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// src/worker.js
var OWNER = "MC-Creator-Jerry";
var REPO = "daily-news";
var BRANCH = "main";
var MODEL = "@cf/meta/llama-4-scout-17b-16e-instruct";
var MODEL_FALLBACK = "@cf/mistralai/mistral-small-3.1-24b-instruct";
var CFG = {
  min_items: 3,
  max_items: 4,
  body_min_chars: 500,
  body_max_chars: 700,
  max_tokens: 11000,
  section_retries: 0,
  // 13 栏并发生成后，单栏偶发失败不再拖垮整期；保留下限防止「标题齐全、内容全空」。
  // 凌晨 RSS 信号少时可能只有部分栏目出内容，10 条是可接受的最低真实内容量。
  min_total_items: 10
};
var SECTION_DEFS = [
  ["\u4E0A\u70ED\u641C", "Trending", "\u{1F525}", null],
  ["\u519B\u4E8B", "Military", "\u{1F396}\uFE0F", "sec-military"],
  ["\u8D22\u7ECF", "Finance & Markets", "\u{1F4B5}", "sec-finance"],
  ["AI", "Artificial Intelligence", "\u{1F916}", "sec-ai"],
  ["\u79D1\u6280", "Technology", "\u{1F4BB}", "sec-industry"],
  ["\u56FD\u9645\u653F\u6CBB", "International Politics", "\u{1F30D}", "sec-politics"],
  ["\u4EA7\u4E1A\u5546\u4E1A", "Industry & Business", "\u{1F3ED}", "sec-industry"],
  ["\u80FD\u6E90\u4E0E\u6C14\u5019", "Energy & Climate", "\u26A1", "sec-energy"],
  ["\u533B\u7597\u5065\u5EB7", "Health & Medicine", "\u{1F3E5}", "sec-health"],
  ["\u534A\u5BFC\u4F53\u4E0E\u786C\u4EF6", "Semiconductors & Hardware", "\u2699\uFE0F", "sec-semiconductor"],
  ["\u822A\u5929\u4E0E\u7A7A\u95F4", "Space & Aerospace", "\u{1F680}", "sec-space"],
  ["\u65B0\u4EA7\u54C1\u53D1\u5E03", "New Product Launch", "\u{1F4E6}", null],
  ["\u793E\u4F1A\u4E0E\u8206\u60C5", "Society & Public Opinion", "\u{1F4F1}", "sec-society"]
];
// 中文查询用宽泛词：窄词（如「科技 新品 突破」）在 Bing News RSS 经常 0 命中，
// 会导致该栏只有英文信号、条数不足而被整期跳过。宽泛词稳定有 10+ 条命中。
var SECTION_RSS = {
  "\u4E0A\u70ED\u641C": ["\u4ECA\u65E5 \u70ED\u70B9", "trending news today"],
  "\u519B\u4E8B": ["\u519B\u4E8B \u65B0\u95FB", "military news"],
  "\u8D22\u7ECF": ["\u8D22\u7ECF \u5E02\u573A", "global markets economy"],
  "AI": ["\u4EBA\u5DE5\u667A\u80FD AI", "artificial intelligence news"],
  "\u79D1\u6280": ["\u79D1\u6280 \u65B0\u95FB", "technology news"],
  "\u56FD\u9645\u653F\u6CBB": ["\u56FD\u9645 \u65B0\u95FB", "world politics"],
  "\u4EA7\u4E1A\u5546\u4E1A": ["\u5546\u4E1A \u65B0\u95FB", "industry business"],
  "\u80FD\u6E90\u4E0E\u6C14\u5019": ["\u80FD\u6E90 \u6C14\u5019", "energy climate"],
  "\u533B\u7597\u5065\u5EB7": ["\u533B\u7597 \u5065\u5EB7", "health medicine"],
  "\u534A\u5BFC\u4F53\u4E0E\u786C\u4EF6": ["\u534A\u5BFC\u4F53 \u82AF\u7247", "semiconductor chip"],
  "\u822A\u5929\u4E0E\u7A7A\u95F4": ["\u822A\u5929 \u536B\u661F", "space aerospace launch"],
  "\u65B0\u4EA7\u54C1\u53D1\u5E03": ["\u65B0\u54C1 \u53D1\u5E03", "new product launch"],
  "\u793E\u4F1A\u4E0E\u8206\u60C5": ["\u793E\u4F1A \u65B0\u95FB", "society news"]
};
var ITEM_NOTE_ZH = "\u4EE5\u4E0A\u5185\u5BB9\u6839\u636E\u516C\u5F00\u62A5\u9053\u6574\u7406\uFF0C\u4EC5\u4F9B\u5FEB\u901F\u4E86\u89E3\u4E8B\u4EF6\u8109\u7EDC\u3002\u5EFA\u8BAE\u7ED3\u5408\u591A\u5BB6\u6743\u5A01\u5A92\u4F53\u4E0E\u5B98\u65B9\u901A\u62A5\u4EA4\u53C9\u6838\u5B9E\uFF0C\u4EE5\u83B7\u53D6\u66F4\u5B8C\u6574\u3001\u51C6\u786E\u7684\u4FE1\u606F\u3002\u6211\u4EEC\u5C06\u6301\u7EED\u5173\u6CE8\u4E8B\u6001\u8FDB\u5C55\uFF0C\u5E76\u5728\u540E\u7EED\u66F4\u65B0\u4E2D\u8865\u5145\u5173\u952E\u53D8\u5316\u4E0E\u5F71\u54CD\u3002\u672C\u6761\u4FE1\u606F\u4EC5\u4F9B\u53C2\u8003\uFF0C\u4E0D\u6784\u6210\u4EFB\u4F55\u6295\u8D44\u3001\u51B3\u7B56\u6216\u884C\u52A8\u5EFA\u8BAE\uFF0C\u8BF7\u4EE5\u6743\u5A01\u53D1\u5E03\u4E3A\u51C6\u3002";
var ITEM_NOTE_EN = "The above is compiled from public reports to help you quickly grasp the event context. We recommend cross-checking with multiple authoritative media and official statements for completeness and accuracy. We will keep monitoring developments and add key changes and impacts in later updates. This information is for reference only and does not constitute investment, decision, or action advice; please rely on authoritative releases.";
var WEEKDAYS = ["\u5468\u65E5", "\u5468\u4E00", "\u5468\u4E8C", "\u5468\u4E09", "\u5468\u56DB", "\u5468\u4E94", "\u5468\u516D"];
var CURRENT_DATE = "";
function staleYears(text, dateStr) {
  var year = Number(String(dateStr || CURRENT_DATE).slice(0, 4));
  if (!year) return [];
  var found = String(text || "").match(/\b20\d{2}\b/g) || [];
  return Array.from(new Set(found.map(Number).filter(function (y) { return y < year - 1; })));
}
__name(staleYears, "staleYears");
function freshnessNote(dateStr) {
  var year = Number(String(dateStr || CURRENT_DATE).slice(0, 4));
  return "今天是 " + dateStr + "（北京时间）。严禁使用 " + (year - 1) + " 年及更早的旧事件；所有事件必须来自下面的实时信号且发生在今天或近 3 天。若无法确认时效，宁可留空，不得编造。";
}
__name(freshnessNote, "freshnessNote");
var DEFAULT_SOURCE_ZH = "\u51FA\u5904\uFF1A\u7EFC\u5408\u5916\u7535\u62A5\u9053";
var DEFAULT_SOURCE_EN = "Source: multiple wire reports";
function escAttr(s) {
  return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
__name(escAttr, "escAttr");
function escText(s) {
  return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
__name(escText, "escText");
function b64EncodeUtf8(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = "";
  const CH = 32768;
  for (let i = 0; i < bytes.length; i += CH) {
    bin += String.fromCharCode.apply(null, bytes.subarray(i, i + CH));
  }
  return btoa(bin);
}
__name(b64EncodeUtf8, "b64EncodeUtf8");
function b64DecodeUtf8(b64) {
  const bin = atob(String(b64).replace(/\s/g, ""));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder("utf-8").decode(bytes);
}
__name(b64DecodeUtf8, "b64DecodeUtf8");
function extractJson(text) {
  if (!text) return null;
  let t = String(text).trim();
  const m = t.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (m) t = m[1].trim();
  try {
    return JSON.parse(t);
  } catch (e) {
  }
  const s = t.indexOf("{"), e2 = t.lastIndexOf("}");
  if (s !== -1 && e2 !== -1 && e2 > s) {
    try {
      return JSON.parse(t.slice(s, e2 + 1));
    } catch (e) {
    }
  }
  return null;
}
__name(extractJson, "extractJson");
async function fetchWithTimeout(url, opts, ms) {
  const ctrl = new AbortController();
  const id = setTimeout(() => ctrl.abort(), ms || 2e4);
  try {
    return await fetch(url, Object.assign({}, opts, { signal: ctrl.signal }));
  } finally {
    clearTimeout(id);
  }
}
__name(fetchWithTimeout, "fetchWithTimeout");
function decodeXml(s) {
  return String(s == null ? "" : s)
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'").replace(/&amp;/g, "&");
}
__name(decodeXml, "decodeXml");
function safeImageUrl(raw) {
  let u = decodeXml(raw || "").trim();
  if (!u) return "";
  if (u.indexOf("//") === 0) u = "https:" + u;
  // Bing 的图片缩略图源站是 http，HTTPS 页面必须用 https，否则被浏览器拦截。
  if (/^http:\/\/(www\.)?bing\.com\//i.test(u)) u = "https://" + u.slice(7);
  if (!/^https?:\/\//i.test(u)) return "";
  try {
    const p = new URL(u);
    if (!p.hostname) return "";
    return p.href;
  } catch (e) {
    return "";
  }
}
__name(safeImageUrl, "safeImageUrl");
function safeLinkUrl(raw) {
  let u = decodeXml(raw || "").trim();
  if (!u) return "";
  if (u.indexOf("//") === 0) u = "https:" + u;
  // Bing news 的 apiclick 跳转链是 http，HTTPS 页面会被混合内容策略拦截；升级到 https。
  if (/^http:\/\//i.test(u)) u = "https://" + u.slice(7);
  if (!/^https:\/\//i.test(u)) return "";
  try {
    const p = new URL(u);
    // Bing apiclick.aspx?url=<encoded> 里包着原始新闻地址，直接取出，避免中间跳转。
    if (/^www\.bing\.com$/i.test(p.hostname) && /\/news\/apiclick\.aspx/i.test(p.pathname)) {
      const inner = p.searchParams.get("url");
      if (inner) {
        let real = inner.trim();
        if (real.indexOf("//") === 0) real = "https:" + real;
        if (/^http:\/\//i.test(real)) real = "https://" + real.slice(7);
        if (/^https:\/\//i.test(real)) {
          try {
            const rp = new URL(real);
            if (rp.hostname && !/^www\.bing\.com$/i.test(rp.hostname)) return rp.href;
          } catch (e) {
          }
        }
      }
    }
    return p.protocol === "https:" ? p.href : "";
  } catch (e) {
    return "";
  }
}
__name(safeLinkUrl, "safeLinkUrl");
// 解析 RSS pubDate，返回 UTC 毫秒；无法解析返回 0。
function parsePubDate(raw) {
  const s = decodeXml(raw || "").trim();
  if (!s) return 0;
  const ms = Date.parse(s);
  return Number.isFinite(ms) ? ms : 0;
}
__name(parsePubDate, "parsePubDate");
// 信号时效性：默认 3 天窗口；时间以北京当天为基准，UTC 时间早 8 小时不影响天数判断。
function signalFresh(pubMs, nowMs, maxDays) {
  if (!pubMs) return true; // 无日期不误杀，交给正文年份校验
  const age = (nowMs - pubMs) / 86400000;
  return age >= -1 && age <= (maxDays || 3);
}
__name(signalFresh, "signalFresh");
function extractRssImage(item, descriptionRaw) {
  const pats = [
    /<News:Image>([\s\S]*?)<\/News:Image>/i,
    /<media:thumbnail[^>]*\burl=["']([^"']+)["']/i,
    /<media:content[^>]*\burl=["']([^"']+)["'][^>]*\bmedium=["']image/i,
    /<media:content[^>]*\bmedium=["']image[^>]*\burl=["']([^"']+)["']/i,
    /<enclosure[^>]*\burl=["']([^"']+)["'][^>]*\btype=["']image\//i,
    /<enclosure[^>]*\btype=["']image\/[^>]*\burl=["']([^"']+)["']/i,
    /<img[^>]*\bsrc=["']([^"']+)["']/i
  ];
  for (const re of pats) {
    const m = item.match(re);
    if (m) {
      const u = safeImageUrl(m[1]);
      if (u) return u;
    }
  }
  // description 被 XML 转义时，<img src> 要先反转义再找。
  const raw = decodeXml(descriptionRaw || "");
  const im = raw.match(/<img[^>]*\bsrc=["']([^"']+)["']/i);
  return im ? safeImageUrl(im[1]) : "";
}
__name(extractRssImage, "extractRssImage");
var STOP_WORDS = /* @__PURE__ */ new Set(["the", "and", "for", "with", "from", "that", "this", "into", "over", "under", "says", "amid", "news", "today", "new", "after", "before", "about"]);
function titleTokens(t) {
  return new Set(String(t || "").toLowerCase().replace(/[^a-z0-9\u4e00-\u9fff]+/g, " ").split(/\s+/).filter(function (w) {
    return w.length > 2 && !STOP_WORDS.has(w);
  }));
}
__name(titleTokens, "titleTokens");
function titleSimilarity(a, b) {
  const A = titleTokens(a), B = titleTokens(b);
  if (!A.size || !B.size) return 0;
  let inter = 0;
  A.forEach(function (w) { if (B.has(w)) inter += 1; });
  return inter / Math.max(1, Math.min(A.size, B.size));
}
__name(titleSimilarity, "titleSimilarity");
// 同一栏目内，把「自带图」借给标题最接近但无图的信号，避免每条都退化成栏目通用图。
function borrowImages(signals) {
  const donors = signals.filter(function (s) { return !!s.image; });
  if (!donors.length) return signals;
  signals.forEach(function (s) {
    if (s.image) return;
    let best = null, bestScore = 0;
    donors.forEach(function (d) {
      const sc = titleSimilarity(s.title, d.title);
      if (sc > bestScore) { bestScore = sc; best = d; }
    });
    if (best && bestScore >= 0.3) s.image = best.image;
  });
  return signals;
}
__name(borrowImages, "borrowImages");
async function fetchRss(zhQuery, enQuery, nowMs, maxItems, maxDays) {
  maxItems = maxItems || 4;
  maxDays = maxDays || 3;
  nowMs = nowMs || Date.now();
  const signals = [];
  const seen = /* @__PURE__ */ new Set();
  // 只取两个源：Google 英文保时效，Bing 中文自带新闻缩略图。
  // 三个源会让单栏 3 次 fetch × 13 栏触发 Cloudflare 单调用 subrequest 上限。
  const feeds = [
    { base: "https://news.google.com/rss/search?q=", q: enQuery, tail: "&hl=en-US&gl=US&ceid=US:en", fallback: "Google News", cap: 5 },
    { base: "https://www.bing.com/news/search?q=", q: zhQuery, tail: "&format=RSS", fallback: "Bing News", cap: 4 }
  ];
  for (const feed of feeds) {
    if (signals.length >= 8) break;
    if (!feed.q) continue;
    const u = feed.base + encodeURIComponent(feed.q) + feed.tail;
    let data = "";
    try {
      const r = await fetchWithTimeout(u, { headers: { "User-Agent": "Mozilla/5.0" } }, 2e4);
      if (!r.ok) {
        console.warn("RSS " + r.status + " " + u.slice(0, 120));
        continue;
      }
      data = await r.text();
    } catch (e) {
      console.warn("RSS failed " + String(e && e.message || e));
      continue;
    }
    const items = data.match(/<item>([\s\S]*?)<\/item>/g) || [];
    let added = 0;
    for (const item of items) {
      const tm = item.match(/<title>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/title>/);
      const sm = item.match(/<source[^>]*>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/source>/) || item.match(/<News:Source>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/News:Source>/i);
      const dm = item.match(/<description>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/description>/);
      const pm = item.match(/<pubDate>([\s\S]*?)<\/pubDate>/);
      const lm = item.match(/<link>([\s\S]*?)<\/link>/);
      const pubMs = parsePubDate(pm ? pm[1] : "");
      const stale = !signalFresh(pubMs, nowMs, maxDays);
      const title = tm ? decodeXml(tm[1]).replace(/<[^>]+>/g, "").trim() : "";
      if (!title || seen.has(title)) continue;
      seen.add(title);
      const source = sm ? decodeXml(sm[1]).trim() : feed.fallback;
      let snippet = dm ? decodeXml(dm[1]).replace(/<[^>]+>/g, "").trim() : "";
      const image = extractRssImage(item, dm ? dm[1] : "");
      signals.push({
        title, source, snippet: snippet.slice(0, 240), date: pm ? pm[1].trim() : "",
        link: lm ? decodeXml(lm[1]).trim() : "", image,
        pubMs, stale
      });
      added += 1;
      if (added >= feed.cap) break;
    }
  }
  // 新鲜信号排前、旧信号兜底：既不整栏空掉，也让 AI 优先采用近期素材。
  signals.sort(function (a, b) { return (a.stale ? 1 : 0) - (b.stale ? 1 : 0); });
  return borrowImages(signals);
}
__name(fetchRss, "fetchRss");
function buildSectionSystem() {
  return "\u4F60\u662F\u4E00\u4F4D\u4E13\u4E1A\u7684\u53CC\u8BED\uFF08\u4E2D\u6587/\u82F1\u6587\uFF09\u5168\u7403\u65B0\u95FB\u7F16\u8F91\uFF0C\u64C5\u957F\u628A\u771F\u5B9E\u7EBF\u7D22\u5199\u6210\u6709\u6DF1\u5EA6\u3001\u7ED3\u6784\u6E05\u6670\u3001\u4E8B\u5B9E\u53EF\u6838\u5B9E\u7684\u957F\u7BC7\u62A5\u9053\u3002\u4F60\u5FC5\u987B\u53EA\u8FD4\u56DE\u4E00\u4E2A\u5408\u6CD5\u7684 JSON \u5BF9\u8C61\uFF0C\u4E0D\u8981\u4EFB\u4F55\u591A\u4F59\u6587\u5B57\u3002";
}
__name(buildSectionSystem, "buildSectionSystem");
function buildSectionUser(zh, en, minItems, maxItems, bodyMin, bodyMax, signals) {
  let sig = "";
  if (signals && signals.length) {
    sig = "\n以下是「实时新闻信号」（来自 Google News / Bing News RSS，含来源与发布时间，仅作事实素材，请用你自己的话深度展开）：\n";
    signals.forEach(function (s2, i) {
      const signalDate = s2.date ? "（发布时间：" + s2.date + "）" : "";
      const staleWarn = s2.stale ? " 【注意：该信号较早，仅在近期信号不足时参考，不要作为今日新事件】" : "";
      sig += "  " + (i + 1) + ") [" + (s2.source || "未知来源") + "] " + (s2.title || "") + signalDate + (s2.image ? " 【有配图】" : "") + staleWarn + "\n     摘要：" + (s2.snippet || "") + "\n";
    });
  } else {
    sig = "\n（警告：未取到任何实时新闻信号。禁止基于模型记忆撰写具体事件；本栏必须返回空 items。）\n";
  }
  return freshnessNote(CURRENT_DATE) + "\n为「" + zh + " (" + en + ")」领域撰写 " + CURRENT_DATE + " 的深度新闻条目，数量 " + minItems + "-" + maxItems + " 条，按重要性排序。\n" + sig + "\n每条是一个迷你深度报道（不是短讯）。每条提供：\n  - t_zh / t_en：简洁双语标题（zh 不超过约 40 字）。\n  - b_zh：中文深度正文 " + bodyMin + "-" + bodyMax + " 字，自然流畅、逻辑递进。\n  - b_en：对应英文深度正文，同等深度。\n  - s_zh / s_en：本条真实来源（媒体/机构名）。必须来自上面的实时信号；查不到写「综合外电报道」/「multiple wire reports」，禁止编造。\n  - si：本条对应的实时信号序号（整数，从 1 开始，必须是上面列出的序号之一）。请优先选用标注「有配图」的信号，让配图与新闻内容对应。\n  - imgs：固定为 []（配图由系统按 si 自动绑定，禁止填写图片地址）。\n只返回严格 JSON：{\"items\":[{\"t_zh\":\"...\",\"t_en\":\"...\",\"b_zh\":\"...\",\"b_en\":\"...\",\"s_zh\":\"...\",\"s_en\":\"...\",\"si\":1,\"imgs\":[]}]}。\n严禁输出任何 " + (Number(CURRENT_DATE.slice(0, 4)) - 2) + " 年及更早的旧事件；若信号不足，宁可返回空 items。";
}
__name(buildSectionUser, "buildSectionUser");
function buildOverviewSystem() {
  return "\u4F60\u662F\u4E13\u4E1A\u53CC\u8BED\u65B0\u95FB\u7F16\u8F91\uFF0C\u4EA7\u51FA\u7B80\u6D01\u7684\u53CC\u8BED\u6BCF\u65E5\u7EFC\u8FF0\u4E0E\u7ED3\u5C3E\u3002\u53EA\u8FD4\u56DE\u5408\u6CD5 JSON \u5BF9\u8C61\u3002";
}
__name(buildOverviewSystem, "buildOverviewSystem");
function buildOverviewUser(topTitles) {
  const bullets = topTitles.map(([tz, te]) => "  - " + tz + " / " + te).join("\n");
  return "\u4ECA\u65E5\u8981\u95FB\u5404\u9886\u57DF\u7684\u5934\u6761\u5982\u4E0B\uFF1A\n" + bullets + '\n\u5199\u4E00\u6BB5\u53CC\u8BED\u6838\u5FC3\u7EFC\u8FF0\uFF08summary_zh / summary_en\uFF0C2-3 \u6BB5\uFF0C\u7EFC\u5408\u5F53\u65E5\u4E3B\u9898\uFF09\u548C\u4E00\u53E5\u4E2D\u6027\u53CC\u8BED\u7ED3\u5C3E\uFF08closing_zh / closing_en\uFF09\u3002\u53EA\u8FD4\u56DE\u4E25\u683C JSON\uFF1A{"summary_zh":"...","summary_en":"...","closing_zh":"...","closing_en":"..."}\u3002\u4E0D\u8981\u7F16\u9020\u5177\u4F53\u4E8B\u4EF6\uFF0C\u53EA\u7528\u4E0A\u9762\u6807\u9898\u5728\u4E3B\u9898\u5C42\u7EFC\u5408\u3002';
}
__name(buildOverviewUser, "buildOverviewUser");
async function callAI(env, system, user) {
  const payload = {
    messages: [
      { role: "system", content: system },
      { role: "user", content: user }
    ],
    temperature: 0.7,
    max_tokens: CFG.max_tokens
  };
  for (const model of [MODEL, MODEL_FALLBACK]) {
    try {
      const res = await env.AI.run(model, payload);
      if (res && typeof res.response === "string" && res.response) return res.response;
      if (res && res.choices && res.choices[0] && res.choices[0].message) return res.choices[0].message.content;
    } catch (e) {
      console.warn("AI model " + model + " failed: " + String(e && e.message || e));
    }
  }
  console.warn("AI call failed for both models");
  return null;
}
__name(callAI, "callAI");
async function generateSection(env, def) {
  const [zh, en, , imgSlug] = def;
  const queries = SECTION_RSS[zh] || [zh, en];
  const nowMs = Date.now();
  let signals = [];
  if (queries && queries.length) {
    signals = await fetchRss(queries[0], queries[queries.length - 1], nowMs);
  }
  // 信号不足时放宽到 14 天再拉一轮，冷门栏也能凑够素材。
  if (signals.length < 3) {
    const relaxed = await fetchRss(queries[0], queries[queries.length - 1], nowMs, 8, 14);
    const seenT = new Set(signals.map(function (s) { return s.title; }));
    relaxed.forEach(function (s) { if (!seenT.has(s.title) && signals.length < 8) { signals.push(s); seenT.add(s.title); } });
    signals.sort(function (a, b) { return (a.stale ? 1 : 0) - (b.stale ? 1 : 0); });
  }
  if (!signals.length) {
    console.warn("No live RSS signals for " + zh + "; refusing to invent news.");
    return null;
  }
  const sysP = buildSectionSystem();
  const usrP = buildSectionUser(zh, en, CFG.min_items, CFG.max_items, CFG.body_min_chars, CFG.body_max_chars, signals);
  for (let attempt = 0; attempt <= CFG.section_retries; attempt++) {
    const content = await callAI(env, sysP, usrP);
    if (!content) continue;
    const data = extractJson(content);
    let items = data && Array.isArray(data.items) ? data.items : null;
    if (!items || !items.length) continue;
    const before = items.length;
    items = items.filter(function (it) {
      const bad = staleYears(JSON.stringify(it), CURRENT_DATE);
      if (bad.length) console.warn("Dropped stale item in " + zh + ": " + bad.join(",") + " " + (it.t_zh || "").slice(0, 60));
      return !bad.length;
    });
    if (!items.length) continue;
    if (items.length !== before) console.warn("Filtered " + (before - items.length) + " stale item(s) in " + zh);
    const usedImgs = /* @__PURE__ */ new Set();
    items.forEach((it, idx) => {
      let si = Number(it.si);
      if (!Number.isInteger(si) || si < 1 || si > signals.length) si = idx + 1;
      const sig = signals[si - 1];
      let img = sig ? safeImageUrl(sig.image) : "";
      if (img && usedImgs.has(img)) img = "";
      if (img) usedImgs.add(img);
      // 兜底：极端情况下同源图片全部失效，退回栏目通用图。
      if (!img && imgSlug) img = "img/" + imgSlug + ".jpg";
      it.imgs = img ? [img] : [];
      it.url = sig ? safeLinkUrl(sig.link) : "";
      if (img) console.log("image " + zh + " item" + (idx + 1) + " <- signal" + si + " " + img.slice(0, 90));
      delete it.si;
    });
    return { zh, en, items };
  }
  return null;
}
__name(generateSection, "generateSection");
function buildSectionsHtml(sections) {
  const out = [];
  SECTION_DEFS.forEach((def, idx) => {
    const [zh, en, icon, imgSlug] = def;
    const sectionFallback = imgSlug ? "img/" + imgSlug + ".jpg" : "";
    const block = idx < sections.length ? sections[idx] : null;
    const items = block && Array.isArray(block.items) ? block.items : [];
    const sid = "sec" + idx;
    out.push('  <div class="section-card" id="' + sid + '">');
    out.push(`    <div class="section-header" onclick="toggleSection('` + sid + `')">`);
    if (sectionFallback) {
      out.push('      <img class="header-art" src="' + escAttr(sectionFallback) + '" alt="" loading="lazy" decoding="async" onload="this.classList.add(\'img-loaded\')" onerror="this.style.display=\'none\'">');
    }
    out.push('      <div class="section-titlebar">');
    out.push('        <span class="section-title" data-zh="' + escAttr(zh) + '" data-en="' + escAttr(en) + '"><span class="section-icon">' + icon + "</span>" + escText(zh) + "</span>");
    out.push('        <span class="section-actions">');
    out.push(`          <button class="fold-btn" onclick="event.stopPropagation();toggleSection('` + sid + `')" id="fold-` + sid + '">\u25BC</button>');
    out.push(`          <button class="fold-btn" onclick="event.stopPropagation();expandSectionItems('` + sid + `')" title="\u5C55\u5F00\u5177\u4F53\u5185\u5BB9">\u{1F4D6}</button>`);
    out.push(`          <button class="tts-btn" onclick="event.stopPropagation();speakSection('` + sid + `')" title="\u6717\u8BFB\u672C\u8282">\u{1F50A}</button>`);
    out.push("        </span>");
    out.push("      </div>");
    out.push("    </div>");
    out.push('    <div class="section-body" id="body-' + sid + '">');
    items.forEach((it, i) => {
      const iid = "item-" + sid + "-" + i;
      const tzh = i + 1 + ". " + (it.t_zh || "");
      const ten = i + 1 + ". " + (it.t_en || "");
      const bzh = it.b_zh || "";
      const ben = it.b_en || "";
      out.push('      <div class="item" id="' + iid + '">');
      out.push(`        <div class="item-title" onclick="toggleItem('` + iid + `')">`);
      out.push('          <strong data-zh="' + escAttr(tzh) + '" data-en="' + escAttr(ten) + '">' + escText(tzh) + "</strong>");
      out.push('          <span class="item-actions">');
      out.push('            <button class="fold-btn" id="fold-' + iid + `" onclick="event.stopPropagation();toggleItem('` + iid + `')">\u25BC</button>`);
      out.push('            <button class="zoom-btn" id="zoom-' + iid + `" onclick="event.stopPropagation();toggleZoomItem('` + iid + `')" title="\u653E\u5927/\u7F29\u5C0F\u5B57\u4F53">\u25A1</button>`);
      out.push('            <button class="fs-btn" id="fs-' + iid + `" onclick="event.stopPropagation();toggleFsItem('` + iid + `')" title="\u653E\u5927\u8BE5\u5185\u5BB9\u81F3\u7F51\u9875\u5168\u5C4F">\u26F6</button>`);
      out.push("          </span>");
      out.push("        </div>");
      out.push('        <div class="item-body" data-zh="' + escAttr(bzh) + '" data-en="' + escAttr(ben) + '">' + escText(bzh) + "</div>");
      let imgs = it.imgs || [];
      if (typeof imgs === "string") imgs = [imgs];
      const figs = [];
      imgs.slice(0, 2).forEach((u0) => {
        const u = String(u0 || "").trim();
        if (!u) return;
        const alt = (it.t_zh || "").split(".").slice(1).join(".").trim();
        const errJs = sectionFallback
          ? "this.onerror=null;this.src=" + JSON.stringify(sectionFallback)
          : "this.onerror=null;this.style.display='none'";
        figs.push('          <img class="item-figure" src="' + escAttr(u) + '" alt="' + escAttr(alt) + '" loading="lazy" decoding="async" onerror="' + escAttr(errJs) + '">');
      });
      if (figs.length) {
        out.push('        <div class="item-figs">');
        out.push(...figs);
        out.push("        </div>");
      }
      let szh = String(it.s_zh || "").trim();
      let sen = String(it.s_en || "").trim();
      if (!szh) szh = DEFAULT_SOURCE_ZH;
      else if (szh.indexOf("\u51FA\u5904") !== 0) szh = "\u51FA\u5904\uFF1A" + szh;
      if (!sen) sen = DEFAULT_SOURCE_EN;
      else if (sen.toLowerCase().indexOf("source") !== 0) sen = "Source: " + sen;
      const srcUrl = safeLinkUrl(it.url);
      if (srcUrl) {
        out.push('        <div class="item-source" data-zh="' + escAttr(szh) + '" data-en="' + escAttr(sen) + '" data-href="' + escAttr(srcUrl) + '"><a class="source-link" href="' + escAttr(srcUrl) + '" target="_blank" rel="noopener noreferrer">' + escText(szh) + '</a></div>');
      } else {
        out.push('        <div class="item-source" data-zh="' + escAttr(szh) + '" data-en="' + escAttr(sen) + '">' + escText(szh) + "</div>");
      }
      out.push("      </div>");
    });
    out.push("    </div>");
    out.push("  </div>");
  });
  return out.join("\n");
}
__name(buildSectionsHtml, "buildSectionsHtml");
function fillTemplate(tpl, sectionsHtml, dateStr, weekdayZh, summaryZh, summaryEn, closingZh, closingEn) {
  tpl = String(tpl).replace(/\r\n?/g, "\n");
  const newSummary = '    <p id="summaryBody" data-zh="' + escAttr(summaryZh) + '" data-en="' + escAttr(summaryEn) + '">' + escText(summaryZh) + "</p>";
  const reSummary = /^[ \t]*<p id="summaryBody">\{\{SUMMARY_BODY\}\}<\/p>[ \t]*$/m;
  if (!reSummary.test(tpl)) return null;
  let out = tpl.replace(reSummary, () => newSummary);
  out = out.replace(
    '<div class="closing" id="closingText">{{CLOSING_TEXT}}</div>',
    () => '<div class="closing" id="closingText" data-zh="' + escAttr(closingZh) + '" data-en="' + escAttr(closingEn) + '">' + escText(closingZh) + "</div>"
  );
  out = out.replace(/\{\{SECTIONS_HTML\}\}/g, () => sectionsHtml);
  out = out.replace(/\{\{DATE\}\}/g, () => dateStr);
  out = out.replace(/\{\{WEEKDAY\}\}/g, () => weekdayZh);
  const disc = '<p data-zh="' + escAttr(ITEM_NOTE_ZH) + '" data-en="' + escAttr(ITEM_NOTE_EN) + '">' + escText(ITEM_NOTE_ZH) + "</p>";
  out = out.replace("{{DISCLAIMER_HTML}}", () => disc);
  const left = out.match(/\{\{[A-Z_]+\}\}/g);
  if (left) return null;
  return out;
}
__name(fillTemplate, "fillTemplate");
function makeGh(env) {
  const token = env.GITHUB_TOKEN;
  const base = "https://api.github.com/repos/" + OWNER + "/" + REPO;
  const headers = {
    "Authorization": "Bearer " + token,
    "User-Agent": "daily-news-generator",
    "Accept": "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28"
  };
  return {
    async getFile(path) {
      const r = await fetchWithTimeout(base + "/contents/" + path + "?ref=" + BRANCH, { headers }, 3e4);
      if (r.status === 404) return null;
      if (!r.ok) throw new Error("gh get " + path + " -> " + r.status);
      const j = await r.json();
      return { sha: j.sha, text: b64DecodeUtf8(j.content || "") };
    },
    async putFile(path, text, message, knownSha) {
      let sha = knownSha || null;
      if (!sha) {
        const cur = await fetchWithTimeout(base + "/contents/" + path + "?ref=" + BRANCH, { headers }, 3e4);
        if (cur.status === 200) {
          const j = await cur.json();
          sha = j.sha;
        }
      }
      const body = { message: message || "update " + path, content: b64EncodeUtf8(text), branch: BRANCH };
      if (sha) body.sha = sha;
      const r = await fetchWithTimeout(base + "/contents/" + path, {
        method: "PUT",
        headers: Object.assign({ "Content-Type": "application/json" }, headers),
        body: JSON.stringify(body)
      }, 6e4);
      if (!r.ok) throw new Error("gh put " + path + " -> " + r.status + " " + (await r.text()).slice(0, 200));
      return true;
    },
    async deleteFile(path, sha, message) {
      const r = await fetchWithTimeout(base + "/contents/" + path, {
        method: "DELETE",
        headers: Object.assign({ "Content-Type": "application/json" }, headers),
        body: JSON.stringify({ message: message || "delete " + path, sha, branch: BRANCH })
      }, 3e4);
      return r.ok;
    },
    async listRoot() {
      const r = await fetchWithTimeout(base + "/contents/?ref=" + BRANCH, { headers }, 3e4);
      if (!r.ok) return [];
      return await r.json();
    }
  };
}
__name(makeGh, "makeGh");
async function run(env, opts) {
  opts = opts || {};
  const now = Date.now();
  const bj = new Date(now + 8 * 3600 * 1e3);
  const dateStr = bj.toISOString().slice(0, 10);
  CURRENT_DATE = dateStr;
  const weekdayZh = WEEKDAYS[bj.getUTCDay()];
  const outName = dateStr + ".html";
  const smoke = !!opts.smoke;
  const force = !!opts.force;
  console.log("daily-news run start date=" + dateStr + " smoke=" + smoke + " force=" + force);
  const gh = makeGh(env);
  if (!force && !smoke) {
    const ex = await gh.getFile(outName);
    if (ex) {
      // HTML 已存在但清单可能没写成功（subrequest 超限/API 抖动），顺手自愈
      try {
        const r = await reconcile(env);
        return { skipped: true, reason: "already exists", file: outName, reconciled: r.dates };
      } catch (e) {
        console.error("daily-news reconcile on skip failed: " + String(e && e.message || e));
        return { skipped: true, reason: "already exists", file: outName };
      }
    }
  }
  const tplFile = await gh.getFile("template.html");
  if (!tplFile) throw new Error("template.html not found in repo");
  const tpl = tplFile.text;
  const defs = smoke ? SECTION_DEFS.slice(0, 2) : SECTION_DEFS;
  // 并发生成：13 栏串行时 AI+RSS 累计极易超过 Cloudflare 单次请求时限被掐断，
  // 表现为「每天靠运气、某些天完全不出刊」。并发把墙钟时间压到单栏量级。
  const sections = await Promise.all(defs.map(async function (def) {
    try {
      const block = await generateSection(env, def);
      return block || { zh: def[0], en: def[1], items: [] };
    } catch (e) {
      console.warn("section failed " + def[0] + ": " + String(e && e.message || e));
      return { zh: def[0], en: def[1], items: [] };
    }
  }));
  if (smoke) {
    const total2 = sections.reduce((n, b) => n + (b.items && b.items.length || 0), 0);
    return { smoke: true, date: dateStr, sections: sections.length, items: total2, sample: (sections[0].items || [])[0] || null };
  }
  // 空栏补生成：13 栏并发时个别栏偶发 AI/信号失败，先针对性重试一次再决定是否跳过。
  // 只补空栏，且复用同一批信号定义，不额外拉全部 RSS，避免 subrequest 超限。
  for (let si2 = 0; si2 < sections.length; si2++) {
    if (sections[si2].items && sections[si2].items.length) continue;
    try {
      const retryBlock = await generateSection(env, defs[si2]);
      if (retryBlock && retryBlock.items && retryBlock.items.length) {
        sections[si2] = retryBlock;
        console.log("recovered empty section " + retryBlock.zh);
      }
    } catch (e) {
      console.warn("section retry failed " + defs[si2][0] + ": " + String(e && e.message || e));
    }
  }
  const totalItems = sections.reduce((n, b) => n + (b.items && b.items.length || 0), 0);
  const emptySections = sections.filter((b) => !b.items || !b.items.length).map((b) => b.zh);
  // 空栏 >=2 就跳过整期：宁可不出刊，也不留「标题齐全、内容全空」的死栏。
  if (emptySections.length >= 2 || totalItems < CFG.min_total_items) {
    console.warn("daily-news skipped " + dateStr + ": items=" + totalItems + " empty=" + emptySections.join(","));
    return {
      ok: false,
      skipped: "insufficient_content",
      date: dateStr,
      items: totalItems,
      emptySections,
      note: "AI \u751F\u6210\u6761\u6570\u4E0D\u8DB3\uFF0C\u5DF2\u8DF3\u8FC7\u672C\u671F\uFF08\u4E0D\u4F1A\u5199\u4ED3\u5E93\uFF09\u3002\u53EF\u7A0D\u540E\u624B\u52A8\u89E6\u53D1\u91CD\u8BD5\u3002"
    };
  }
  const topTitles = [];
  sections.forEach((b) => (b.items || []).slice(0, 2).forEach((it) => topTitles.push([it.t_zh || "", it.t_en || ""])));
  const ovRaw = await callAI(env, buildOverviewSystem(), buildOverviewUser(topTitles));
  const ov = extractJson(ovRaw) || {};
  // 概览 AI 失败时不留空：用头条拼一段中性综述，保证页面结构完整。
  const fallbackOverview = topTitles.slice(0, 6).map(function (p) { return p[0]; }).filter(Boolean).join("；");
  const summaryFallback = fallbackOverview ? ("今日要闻焦点：" + fallbackOverview + "。以下内容依据公开报道整理，请以权威发布为准。") : "今日各领域要闻如下，内容依据公开报道整理。";
  const closingFallback = "以上为今日全球要闻速览，将持续关注后续进展。";
  const sectionsHtml = buildSectionsHtml(sections);
  const out = fillTemplate(
    tpl,
    sectionsHtml,
    dateStr,
    weekdayZh,
    ov.summary_zh || summaryFallback,
    ov.summary_en || "Today's headlines are summarized below from public reports.",
    ov.closing_zh || closingFallback,
    ov.closing_en || "Stay tuned for further developments."
  );
  if (!out) throw new Error("fill_template failed (leftover placeholders?)");
  const keepFrom = new Date(now + 8 * 3600 * 1e3 - 24 * 3600 * 1e3).toISOString().slice(0, 10);
  // 关键顺序：HTML -> dates.json -> index -> 清理旧文件。
  // 旧实现把 manifest 放在最后，subrequest 触顶时前面已提交、唯独清单没写，
  // 主页按 dates.json 渲染，表现为「断更」。清单紧跟 HTML，避免死链也避免漏写。
  await gh.putFile(outName, out, "\u6BCF\u65E5\u5168\u7403\u8981\u95FB " + dateStr + " [\u514D\u8D39\xB7\u4E91\u7AEF]");
  const datesFile = await gh.getFile("dates.json");
  let manifest = { updated: "", dates: [] };
  if (datesFile) {
    try {
      manifest = JSON.parse(datesFile.text.replace(/^\uFEFF/, ""));
    } catch (e) {
    }
  }
  if (!Array.isArray(manifest.dates)) manifest.dates = [];
  if (!manifest.dates.some((d) => d && d.date === dateStr)) manifest.dates.unshift({ date: dateStr, file: outName });
  const before = manifest.dates.length;
  manifest.dates = manifest.dates.filter((d) => d && String(d.date || "") >= keepFrom);
  const pruned = before - manifest.dates.length;
  manifest.dates.sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
  manifest.updated = new Date(now).toISOString();
  await gh.putFile("dates.json", JSON.stringify(manifest), "\u66F4\u65B0 dates.json", datesFile && datesFile.sha);
  const idxFile = await gh.getFile("index.html");
  if (idxFile) {
    const newIdx = idxFile.text.replace(/(id="gotoNews"[^>]*href=")[^"]*(")/, (m, a, b) => a + outName + b);
    if (newIdx !== idxFile.text) await gh.putFile("index.html", newIdx, "\u66F4\u65B0 gotoNews -> " + outName, idxFile.sha);
  }
  // 旧 HTML 清理放最后，失败不影响清单与主页
  let removed = [];
  try {
    const root = await gh.listRoot();
    for (const f of root) {
      const m = /^(\d{4}-\d{2}-\d{2})\.html$/.exec(f.name);
      if (m && m[1] < keepFrom) {
        if (await gh.deleteFile(f.name, f.sha)) removed.push(f.name);
      }
    }
  } catch (e) {
  }
  // sitemap：始终反映当前清单，避免长期停留在建站初期的日期。
  try {
    const siteBase = "https://mc-creator-jerry.github.io/daily-news/";
    const urls = [siteBase].concat(manifest.dates.map(function (d) { return siteBase + d.file; }));
    const smText = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
      urls.map(function (u) { return '  <url><loc>' + u + '</loc><changefreq>daily</changefreq></url>'; }).join("\n") +
      "\n</urlset>\n";
    const smFile = await gh.getFile("sitemap.xml");
    await gh.putFile("sitemap.xml", smText, "\u66F4\u65B0 sitemap " + dateStr, smFile && smFile.sha);
  } catch (e) {
    console.warn("sitemap update failed: " + String(e && e.message || e));
  }
  const total = sections.reduce((n, b) => n + (b.items && b.items.length || 0), 0);
  console.log("daily-news published " + outName + " items=" + total + " pruned=" + pruned);
  return { ok: true, file: outName, sections: sections.length, items: total, bytes: out.length, removed, pruned };
}

// 独立自愈：只同步清单与入口，不跑 RSS/AI，subrequest 极少，供定时任务与手动调用
async function reconcile(env) {
  const now = Date.now();
  const gh = makeGh(env);
  const root = await gh.listRoot();
  const keepFrom = new Date(now + 8 * 3600 * 1e3 - 24 * 3600 * 1e3).toISOString().slice(0, 10);
  const days = [];
  for (const f of root) {
    const m = /^(\d{4}-\d{2}-\d{2})\.html$/.exec(f.name);
    if (m && m[1] >= keepFrom) days.push({ date: m[1], file: f.name });
  }
  days.sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
  const datesFile = await gh.getFile("dates.json");
  let manifest = { updated: "", dates: [] };
  if (datesFile) {
    try {
      manifest = JSON.parse(datesFile.text.replace(/^\uFEFF/, ""));
    } catch (e) {
    }
  }
  if (!Array.isArray(manifest.dates)) manifest.dates = [];
  const seen = new Set(days.map((d) => d.date));
  for (const d of manifest.dates) {
    if (d && d.date >= keepFrom && !seen.has(d.date)) {
      days.push({ date: d.date, file: d.file });
      seen.add(d.date);
    }
  }
  days.sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
  const updated = { dates: days, updated: new Date(now).toISOString() };
  await gh.putFile("dates.json", JSON.stringify(updated), "\u81EA\u6108 dates.json", datesFile && datesFile.sha);
  const newest = days[0];
  let indexFixed = false;
  if (newest) {
    const idxFile = await gh.getFile("index.html");
    if (idxFile) {
      const newIdx = idxFile.text.replace(/(id="gotoNews"[^>]*href=")[^"]*(")/, (m, a, b) => a + newest.file + b);
      if (newIdx !== idxFile.text) {
        await gh.putFile("index.html", newIdx, "\u81EA\u6108 gotoNews -> " + newest.file, idxFile.sha);
        indexFixed = true;
      }
    }
  }
  return { ok: true, mode: "reconcile", dates: days, indexFixed };
}
__name(reconcile, "reconcile");
__name(run, "run");
var worker_default = {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname !== "/" && url.pathname !== "/run" && url.pathname !== "/health" && url.pathname !== "/reconcile") {
      return new Response("daily-news-generator", { status: 200 });
    }
    const key = url.searchParams.get("key");
    if (!env.RUN_KEY || key !== env.RUN_KEY) {
      return new Response("forbidden", { status: 403 });
    }
    if (url.pathname === "/health") {
      return Response.json({ ok: true, time: new Date().toISOString(), last_date: CURRENT_DATE || null });
    }
    if (url.pathname === "/reconcile") {
      try {
        return Response.json(await reconcile(env));
      } catch (e) {
        console.error("daily-news reconcile failed: " + String(e && e.stack || e));
        return Response.json({ error: String(e && e.message || e) }, { status: 500 });
      }
    }
    const smoke = url.searchParams.get("smoke") === "1";
    const force = url.searchParams.get("force") === "1";
    const wait = url.searchParams.get("wait") === "1";
    if (smoke || wait) {
      try {
        const r = await run(env, { smoke, force });
        return Response.json(r);
      } catch (e) {
        console.error("daily-news run failed: " + String(e && e.stack || e));
        return Response.json({ error: String(e && e.message || e) }, { status: 500 });
      }
    }
    ctx.waitUntil(run(env, { force }).then(function (r) {
      console.log("daily-news run result " + JSON.stringify(r));
    }).catch(function (e) {
      console.error("daily-news run failed: " + String(e && e.stack || e));
    }));
    return new Response("started", { status: 202 });
  },
  async scheduled(event, env, ctx) {
    // 两个 cron 互不叠加 subrequest：20:00 UTC(北京04:00) 生成；22:00 UTC(北京06:00) 只自愈清单
    // 用「小时」判断而非整串匹配，改 cron 时间也不会让自愈任务误跑生成。
    const cron = String((event && event.cron) || "");
    const hour = (cron.split(/\s+/)[1] || "");
    const task = hour === "22" ? reconcile(env) : run(env, {});
    ctx.waitUntil(task.then(function (r) {
      console.log("daily-news scheduled " + cron + " " + JSON.stringify(r));
    }).catch(function (e) {
      console.error("daily-news scheduled " + cron + " failed: " + String(e && e.stack || e));
    }));
  }
};
export {
  worker_default as default
};
//# sourceMappingURL=worker.js.map

