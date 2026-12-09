import http from 'node:http';
import { readFile } from 'node:fs/promises';
const files = {'/':'index.html','/index.html':'index.html','/app.js':'app.js','/styles.css':'styles.css'};
const types = {html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8'};
const port = Number(process.env.PORT || 3000);
http.createServer(async (req,res) => {
  const file = files[new URL(req.url,'http://localhost').pathname];
  if (!file) { res.writeHead(404); res.end('No encontrado'); return; }
  try { const content = await readFile(new URL(file,import.meta.url)); res.writeHead(200,{'Content-Type':types[file.split('.').pop()]}); res.end(content); }
  catch {res.writeHead(500);res.end('No se pudo cargar la aplicación');}
}).listen(port,'127.0.0.1',()=>console.log(`Mis tickets: http://localhost:${port}`));
