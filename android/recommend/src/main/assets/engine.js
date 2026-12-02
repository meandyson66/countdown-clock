"use strict";

const macauEndpoint = "https://history.macaumarksix.com/history/";
const endpoint = "https://info.cld.hkjc.com/graphql/base-get/";

// The official website's allowlisted query requires the complete fragment.
const query = `query marksixResult($lastNDraw: Int, $startDate: String, $endDate: String, $drawType: LotteryDrawType) {
  lotteryDraws(lastNDraw: $lastNDraw, startDate: $startDate, endDate: $endDate, drawType: $drawType) {
    ...lotteryDrawsFragment
  }
}
fragment lotteryDrawsFragment on LotteryDraw {
  id
  year
  no
  openDate
  closeDate
  drawDate
  status
  snowballCode
  snowballName_en
  snowballName_ch
  lotteryPool {
    sell
    status
    totalInvestment
    jackpot
    unitBet
    estimatedPrize
    derivedFirstPrizeDiv
    lotteryPrizes {
      type
      winningUnit
      dividend
    }
  }
  drawResult {
    drawnNo
    xDrawnNo
  }
}`;

const tabs = [...document.querySelectorAll("[data-kind]")];
const title = document.querySelector("#draw-title");
const status = document.querySelector("#status");
const results = document.querySelector("#results");
const refresh = document.querySelector("#refresh");
const source = document.querySelector("#source");

const kinds = {
  new: { title: "新澳门", code: "macaujc2" },
  macau: { title: "澳门", code: "macaujc" },
  hk: { title: "香港六合彩" },
};
for (const kind of Object.values(kinds)) {
  kind.draws = [];
  kind.message = "";
}
let selected = "hk";

function makeDraw(period, rawDate, numbers) {
  const date = /^\d{4}-\d{2}-\d{2}/.exec(rawDate)?.[0];
  if (!date || !/^\d+$/.test(period) || numbers.length !== 7 ||
      new Set(numbers).size !== 7 ||
      numbers.some((number) => !Number.isInteger(number) || number < 1 || number > 49)) return [];
  return [{ date, period, normal: numbers.slice(0, 6), extra: numbers[6] }];
}

function parseHongKong(payload) {
  const rows = payload.data?.lotteryDraws;
  if (payload.errors?.length || !Array.isArray(rows)) throw new Error("接口返回异常");
  return rows.flatMap((row) => {
    const normal = row?.drawResult?.drawnNo;
    if (!Array.isArray(normal) || normal.length !== 6 ||
        !/^\d{4}$/.test(row.year) || !Number.isInteger(row.no) || row.no < 1) return [];
    return makeDraw(row.year + String(row.no).padStart(3, "0"), row.drawDate, [...normal, row.drawResult.xDrawnNo]);
  });
}

function parseMacau(payload) {
  if (payload.result === false || !Array.isArray(payload.data)) throw new Error("接口返回异常");
  return payload.data.flatMap((row) => {
    if (!row?.openCode) return [];
    const numbers = String(row.openCode).split(/[,，+\s|]+/).map(Number);
    if (numbers.length === 6) {
      const extra = ["special", "specialNum", "special_number", "tm", "te", "tema", "specialCode"]
        .map((key) => Number(row[key])).find((number) => Number.isInteger(number) && number >= 1 && number <= 49);
      numbers.push(extra);
    }
    return makeDraw(String(row.expect ?? ""), row.openTime, numbers);
  });
}

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function drawCard(draw, hongKong) {
  const card = element("article");
  const header = element("header");
  const date = element("time", draw.date);
  date.dateTime = draw.date;
  const period = hongKong ? draw.period.slice(0, 4) + "/" + draw.period.slice(4) : draw.period;
  header.append(element("strong", period + "期"), date);

  const balls = element("div", null, "balls");
  for (const number of draw.normal) {
    balls.append(element("span", String(number).padStart(2, "0"), "ball"));
  }
  const special = element("span", "特别号", "special");
  special.append(element("span", String(draw.extra).padStart(2, "0"), "ball extra"));
  balls.append(special);
  card.append(header, balls);
  return card;
}

function render() {
  const kind = kinds[selected];
  const hongKong = selected === "hk";
  for (const tab of tabs) tab.setAttribute("aria-pressed", String(tab.dataset.kind === selected));
  title.textContent = kind.title;
  status.textContent = kind.message;
  status.hidden = !kind.message;
  refresh.disabled = Boolean(kind.request);
  source.hidden = !hongKong;
  document.querySelector("#macau-source").hidden = hongKong;
  results.replaceChildren(...kind.draws.map((draw) => drawCard(draw, hongKong)));
}

async function getJson(url, signal, headers) {
  const response = await fetch(url, { signal, headers, cache: "no-store" });
  if (!response.ok) throw new Error("读取失败");
  return response.json();
}

const recentDraws = (draws) => [...new Map(draws.map((draw) => [draw.period, draw])).values()]
  .sort((a, b) => b.date.localeCompare(a.date) || Number(b.period) - Number(a.period))
  .slice(0, 10);

async function fetchDraws(kind, signal) {
  if (!kind.code) {
    const url = new URL(endpoint);
    url.search = new URLSearchParams({ query, variables: JSON.stringify({ lastNDraw: 10 }) });
    return recentDraws(parseHongKong(await getJson(url, signal, { "Content-Type": "application/json" })));
  }
  const year = Number(new Intl.DateTimeFormat("en", { year: "numeric", timeZone: "Asia/Macau" }).format(new Date()));
  const yearDraws = async (value) => parseMacau(await getJson(macauEndpoint + kind.code + "/y/" + value, signal));
  const current = await yearDraws(year);
  if (current.length >= 10) return recentDraws(current);
  try {
    return recentDraws([...(await yearDraws(year - 1)), ...current]);
  } catch (error) {
    if (current.length) return recentDraws(current);
    throw error;
  }
}

async function loadDraws() {
  const kind = kinds[selected];
  if (kind.request) return;
  const controller = new AbortController();
  kind.request = controller;
  const timeout = setTimeout(() => controller.abort(), 12000);
  kind.message = "正在读取" + kind.title + "开奖数据…";
  render();
  try {
    const latest = await fetchDraws(kind, controller.signal);
    if (!latest.length) throw new Error("暂无有效开奖结果");
    kind.draws = latest;
    kind.message = "";
  } catch {
    kind.message = kind.draws.length ? "刷新失败，以下为上次取得的开奖结果。" : "暂时无法读取开奖结果，请点刷新重试。";
  } finally {
    clearTimeout(timeout);
    kind.request = undefined;
    render();
  }
}

for (const tab of tabs) {
  tab.addEventListener("click", () => {
    selected = tab.dataset.kind;
    if (!kinds[selected].draws.length && !kinds[selected].request) loadDraws();
    else render();
  });
}
refresh.addEventListener("click", loadDraws);
loadDraws();
