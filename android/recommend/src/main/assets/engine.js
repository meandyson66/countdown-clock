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
const yearSelect = document.querySelector("#draw-year");
const historyLink = document.querySelector("#history-link");

const kinds = {
  new: { title: "新澳门", code: "macaujc2", firstYear: 2020 },
  macau: { title: "澳门", code: "macaujc", firstYear: 2020 },
  hk: { title: "香港六合彩", firstYear: 1993 },
};
const red = new Set([1, 2, 7, 8, 12, 13, 18, 19, 23, 24, 29, 30, 34, 35, 40, 45, 46]);
const blue = new Set([3, 4, 9, 10, 14, 15, 20, 25, 26, 31, 36, 37, 41, 42, 47, 48]);
const waveNames = { red: "红波", blue: "蓝波", green: "绿波" };
const waveFor = (number) => red.has(number) ? "red" : blue.has(number) ? "blue" : "green";
const formatNumber = (number) => String(number).padStart(2, "0");

for (const kind of Object.values(kinds)) {
  kind.views = new Map();
  kind.years = new Map();
  kind.activeYear = "";
}
let selected = "hk";

function thisYear() {
  return Number(new Intl.DateTimeFormat("en", { year: "numeric", timeZone: "Asia/Macau" }).format(new Date()));
}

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

function ball(number, extra = false) {
  const wave = waveFor(number);
  const label = formatNumber(number);
  const node = element("span", label, "ball wave-" + wave + (extra ? " extra" : ""));
  node.setAttribute("aria-label", label + "，" + waveNames[wave]);
  return node;
}

function renderWaveTable() {
  const table = document.querySelector("#wave-table");
  for (const [wave, name] of Object.entries(waveNames)) {
    const row = element("div", null, "wave-row");
    row.append(element("strong", name));
    const numbers = element("div", null, "balls");
    for (let number = 1; number <= 49; number += 1) {
      if (waveFor(number) === wave) numbers.append(ball(number));
    }
    row.append(numbers);
    table.append(row);
  }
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
    balls.append(ball(number));
  }
  const special = element("span", "特别号", "special");
  special.append(ball(draw.extra, true));
  balls.append(special);
  card.append(header, balls);
  return card;
}

function viewFor(kind) {
  if (!kind.views.has(kind.activeYear)) kind.views.set(kind.activeYear, { draws: [], message: "" });
  return kind.views.get(kind.activeYear);
}

function renderYears(kind) {
  const current = thisYear();
  const years = [new Option("最近 10 期", "")];
  for (let year = current; year >= kind.firstYear; year -= 1) {
    years.push(new Option(year + " 年", String(year)));
  }
  yearSelect.replaceChildren(...years);
  yearSelect.value = kind.activeYear;
}

function render() {
  const kind = kinds[selected];
  const view = viewFor(kind);
  const hongKong = selected === "hk";
  for (const tab of tabs) tab.setAttribute("aria-pressed", String(tab.dataset.kind === selected));
  title.textContent = kind.title;
  status.textContent = view.message;
  status.hidden = !view.message;
  refresh.disabled = Boolean(view.request);
  source.hidden = !hongKong;
  document.querySelector("#macau-source").hidden = hongKong;
  historyLink.hidden = !kind.activeYear;
  results.replaceChildren(...view.draws.map((draw) => drawCard(draw, hongKong)));
}

async function getJson(url, signal, headers) {
  const response = await fetch(url, { signal, headers, cache: "no-store" });
  if (!response.ok) throw new Error("读取失败");
  return response.json();
}

const sortDraws = (draws) => [...new Map(draws.map((draw) => [draw.period, draw])).values()]
  .sort((a, b) => b.date.localeCompare(a.date) || Number(b.period) - Number(a.period));

async function fetchHongKong(variables, signal) {
  const url = new URL(endpoint);
  url.search = new URLSearchParams({ query, variables: JSON.stringify(variables) });
  return parseHongKong(await getJson(url, signal, { "Content-Type": "application/json" }));
}

async function fetchYear(kind, year, signal, refreshYear = false) {
  if (!refreshYear && kind.years.has(year)) return kind.years.get(year);
  let draws;
  if (kind.code) {
    draws = parseMacau(await getJson(macauEndpoint + kind.code + "/y/" + year, signal));
  } else {
    // The HKJC results API accepts short date ranges. Query one quarter at a time.
    const quarters = [["0101", "0331"], ["0401", "0630"], ["0701", "0930"], ["1001", "1231"]];
    const chunks = await Promise.all(quarters.map(([start, end]) =>
      fetchHongKong({ startDate: year + start, endDate: year + end, drawType: "All" }, signal)));
    draws = chunks.flat();
  }
  const requestedYear = sortDraws(draws.filter((draw) => draw.date.startsWith(year + "-")));
  kind.years.set(year, requestedYear);
  return requestedYear;
}

async function fetchLatest(kind, signal, refreshYear) {
  if (!kind.code) return sortDraws(await fetchHongKong({ lastNDraw: 10 }, signal)).slice(0, 10);
  const year = thisYear();
  const current = await fetchYear(kind, year, signal, refreshYear);
  if (current.length >= 10) return current.slice(0, 10);
  try {
    return [...current, ...(await fetchYear(kind, year - 1, signal, refreshYear))].slice(0, 10);
  } catch (error) {
    if (current.length) return current;
    throw error;
  }
}

async function loadDraws(force = false) {
  const kind = kinds[selected];
  const view = viewFor(kind);
  const year = kind.activeYear;
  if (view.request || (view.loaded && !force)) {
    render();
    return;
  }
  const controller = new AbortController();
  view.request = controller;
  const timeout = setTimeout(() => controller.abort(), 16000);
  view.message = "正在读取" + kind.title + "开奖数据…";
  render();
  try {
    view.draws = year ? await fetchYear(kind, Number(year), controller.signal, force)
      : await fetchLatest(kind, controller.signal, force);
    view.loaded = true;
    view.message = year ? (view.draws.length ? year + " 年共 " + view.draws.length + " 期" : year + " 年的数据源未返回开奖记录。")
      : (view.draws.length ? "" : "数据源暂无近期开奖记录。");
  } catch {
    view.message = view.draws.length ? "刷新失败，以下为上次取得的开奖结果。" : "暂时无法读取开奖结果，请点刷新重试。";
  } finally {
    clearTimeout(timeout);
    view.request = undefined;
    if (kind === kinds[selected] && year === kind.activeYear) render();
  }
}

for (const tab of tabs) {
  tab.addEventListener("click", () => {
    selected = tab.dataset.kind;
    renderYears(kinds[selected]);
    loadDraws();
  });
}
yearSelect.addEventListener("change", () => {
  kinds[selected].activeYear = yearSelect.value;
  loadDraws();
});
refresh.addEventListener("click", () => loadDraws(true));
renderWaveTable();
renderYears(kinds[selected]);
loadDraws();
