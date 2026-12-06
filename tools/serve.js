import { createServer } from 'node:http';
import { createReadStream, statSync } from 'node:fs';
import { resolve, extname, sep } from 'node:path';
import { attachRoom } from '../server/local-room.js';
const root = resolve(process.argv[2] || '.');
const port = Number(process.env.PORT || 5173);
const types = {'.js':'text/javascript','.html':'text/html','.css':'text/css','.gz':'application/octet-stream','.json':'application/json','.webp':'image/webp','.mp3':'audio/mpeg'};
const server = createServer((req,res) => {
  try {
    const url = new URL(req.url,'http://localhost');
    const file = resolve(root,'.'+decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname));
    if (!file.startsWith(root+sep) || !statSync(file).isFile()) throw Error();
    res.writeHead(200,{'Content-Type':types[extname(file)] || 'application/octet-stream','Cache-Control':'no-store'});
    createReadStream(file).pipe(res);
  } catch { res.writeHead(404).end('Not found'); }
});
const testClock = Number(process.env.CAMPUS_TEST_TIME);
// Start the test weather window when the room is first used.
let roomStarted;
attachRoom(server,Number.isFinite(testClock)?()=>{
  const now=Date.now();
  roomStarted??=now;
  return testClock+now-roomStarted;
}:Date.now);
server.listen(port,'127.0.0.1',() => console.log('http://127.0.0.1:'+port));
