const http = require('node:http');
const { createReadStream, statSync } = require('node:fs');
const { networkInterfaces } = require('node:os');
const { join } = require('node:path');
const { spawn } = require('node:child_process');

const lan = process.argv.includes('--lan');
const port = Number(process.env.KE3_PORT || (lan ? 8767 : 8766));
const localUrl = `http://127.0.0.1:${port}/`;
const types = new Map([
  ['index.html', 'text/html; charset=utf-8'],
  ['simulator.css', 'text/css; charset=utf-8'],
  ['simulator.js', 'text/javascript; charset=utf-8'],
  ['light-dial.js', 'text/javascript; charset=utf-8'],
  ['cues.js', 'text/javascript; charset=utf-8'],
  ['course-storage.js', 'text/javascript; charset=utf-8'],
  ['course-editor.js', 'text/javascript; charset=utf-8'],
  ['course-editor.css', 'text/css; charset=utf-8'],
  ['assets/lesson.mp4', 'video/mp4'],
  ['assets/road-poster.jpg', 'image/jpeg'],
  ['assets/wheel.png', 'image/png'],
  ['assets/dashboard-plate.png', 'image/png'],
]);

function readRange(header, size) {
  const match = /^bytes=(\d*)-(\d*)$/.exec(header);
  if (!match || !size || (!match[1] && !match[2])) return null;
  const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(Number(match[2]), size - 1) : size - 1;
  return Number.isSafeInteger(start) && start <= end ? { start, end } : null;
}

const server = http.createServer((request, response) => {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }

  const route = (request.url || '/').split('?')[0];
  const name = route === '/' ? 'index.html' : route.slice(1);
  const type = types.get(name);
  if (!type) { response.writeHead(404).end(); return; }

  const file = join(__dirname, name);
  let size;
  try { size = statSync(file).size; }
  catch { response.writeHead(404).end(); return; }

  const headers = {
    'Content-Type': type,
    'Accept-Ranges': 'bytes',
    'Cache-Control': 'no-cache',
    'X-Content-Type-Options': 'nosniff',
    'X-KE3-Simulator': '1',
  };
  const range = request.headers.range ? readRange(request.headers.range, size) : undefined;
  if (range === null) {
    response.writeHead(416, { ...headers, 'Content-Range': `bytes */${size}` }).end();
    return;
  }

  if (range) {
    headers['Content-Range'] = `bytes ${range.start}-${range.end}/${size}`;
    headers['Content-Length'] = range.end - range.start + 1;
  } else {
    headers['Content-Length'] = size;
  }
  response.writeHead(range ? 206 : 200, headers);
  if (request.method === 'HEAD') { response.end(); return; }
  const stream = createReadStream(file, range);
  stream.on('error', () => response.destroy());
  response.on('close', () => stream.destroy());
  stream.pipe(response);
});

server.on('error', (error) => {
  console.error(`启动失败（端口 ${port}）`, error.message);
  process.exitCode = 1;
});
server.listen(port, lan ? '0.0.0.0' : '127.0.0.1', () => {
  console.log(`电脑打开 ${localUrl}`);
  if (lan) {
    for (const addresses of Object.values(networkInterfaces())) {
      for (const address of addresses ?? []) {
        if (address.family === 'IPv4' && !address.internal && !address.address.startsWith('169.254.')) {
          console.log(`同 Wi-Fi 手机打开 http://${address.address}:${port}/`);
        }
      }
    }
  }
  console.log('保持窗口开启。按 Ctrl+C 停止。');
  if (process.platform === 'win32' && process.argv.includes('--open')) {
    const browser = spawn('rundll32.exe', ['url.dll,FileProtocolHandler', localUrl], { stdio: 'ignore', windowsHide: true });
    browser.on('error', () => console.log(`请在浏览器打开 ${localUrl}`));
  }
});
