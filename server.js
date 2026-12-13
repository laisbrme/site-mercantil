const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const nodemailer = require('nodemailer');

const root = __dirname;
const publicRoot = path.join(root, 'public');
const companyEmail = 'mercantilcorteedobram@gmail.com';
const testRecipient = 'laisbrme@gmail.com';
const recipient = process.env.QUOTE_TO || (process.env.NODE_ENV === 'production' ? companyEmail : testRecipient);
const maxBodyBytes = 12 * 1024;
const allowedServices = new Set([
  'Corte de chapas',
  'Dobra de chapas',
  'Peças personalizadas',
  'Outro projeto sob medida'
]);
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8'
};

function json(res, status, payload) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff'
  });
  res.end(JSON.stringify(payload));
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    let tooLarge = false;
    const chunks = [];
    req.on('data', (chunk) => {
      if (tooLarge) return;
      size += chunk.length;
      if (size > maxBodyBytes) {
        tooLarge = true;
        chunks.length = 0;
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (tooLarge) {
        reject(Object.assign(new Error('too_large'), { statusCode: 413 }));
        return;
      }
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(Object.assign(new Error('invalid_json'), { statusCode: 400 }));
      }
    });
    req.on('error', reject);
  });
}

function cleanString(value, maxLength) {
  return typeof value === 'string' ? value.trim().slice(0, maxLength) : '';
}

async function handleQuote(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    json(res, 405, { ok: false, message: 'Use o formulário para enviar seu pedido.' });
    return;
  }
  if (!req.headers['content-type']?.toLowerCase().includes('application/json')) {
    json(res, 415, { ok: false, message: 'Não foi possível ler o formulário. Tente novamente.' });
    return;
  }

  let data;
  try {
    data = await readJson(req);
  } catch (error) {
    if (!res.headersSent && !res.destroyed) {
      json(res, error.statusCode || 400, {
        ok: false,
        message: error.statusCode === 413 ? 'O formulário ficou grande demais. Reduza os detalhes e tente novamente.' : 'Não foi possível ler o formulário. Confira os campos e tente novamente.'
      });
    }
    return;
  }

  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    json(res, 400, { ok: false, message: 'Não foi possível ler o formulário. Confira os campos e tente novamente.' });
    return;
  }

  // Honeypot anti-spam: silently accept bots without sending an email.
  if (cleanString(data.website, 200)) {
    json(res, 200, { ok: true, message: 'Pedido enviado com sucesso.' });
    return;
  }

  const name = cleanString(data.nome, 120);
  const phone = cleanString(data.telefone, 50);
  const email = cleanString(data.email, 254);
  const service = cleanString(data.servico, 80);
  const message = cleanString(data.mensagem, 3000);
  const validEmail = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email);

  if (!name || !validEmail || !allowedServices.has(service)) {
    json(res, 400, { ok: false, message: 'Confira seu nome, e-mail e serviço antes de enviar.' });
    return;
  }
  if (!process.env.MERCANTIL_GMAIL_USER || !process.env.MERCANTIL_GMAIL_APP_PASSWORD) {
    json(res, 503, { ok: false, message: 'O envio de e-mail ainda não está configurado. Tente novamente mais tarde.' });
    return;
  }

  const transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: {
      user: process.env.MERCANTIL_GMAIL_USER,
      pass: process.env.MERCANTIL_GMAIL_APP_PASSWORD
    },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000
  });
  const body = [
    'Novo pedido de orçamento — Mercantil Corte e Dobra',
    '',
    `Nome: ${name}`,
    `Telefone: ${phone || 'Não informado'}`,
    `E-mail para resposta: ${email}`,
    `Serviço: ${service}`,
    '',
    'Detalhes do projeto:',
    message || 'Não informado'
  ].join('\n');

  try {
    await transporter.sendMail({
      from: { name: 'Mercantil Corte e Dobra', address: process.env.MERCANTIL_GMAIL_USER },
      to: recipient,
      replyTo: { name, address: email },
      subject: `Pedido de orçamento — ${service}`,
      text: body
    });
    json(res, 200, { ok: true, message: 'Pedido enviado com sucesso. A gente retorna pelo e-mail informado.' });
  } catch (error) {
    // Avoid logging message contents, addresses, or authentication data.
    console.error('[quote] Gmail send failed:', String(error.code || error.name || 'send_error').slice(0, 80));
    json(res, 502, { ok: false, message: 'Não foi possível enviar agora. Aguarde um instante e tente novamente.' });
  }
}

const server = http.createServer(async (req, res) => {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  } catch {
    res.writeHead(400).end('Bad request');
    return;
  }

  if (pathname === '/api/quote') {
    await handleQuote(req, res);
    return;
  }
  if (pathname === '/_health') {
    json(res, 200, { ok: true });
    return;
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { 'Allow': 'GET, HEAD' }).end('Method not allowed');
    return;
  }

  let target;
  if (pathname.startsWith('/assets/')) {
    target = path.join(publicRoot, pathname.slice(1));
  } else if (pathname === '/manus-routes.json') {
    target = path.join(publicRoot, 'manus-routes.json');
  } else {
    target = path.join(root, pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, ''));
  }
  if (!target.startsWith(root + path.sep)) {
    res.writeHead(403).end('Forbidden');
    return;
  }

  fs.readFile(target, (error, data) => {
    if (error) {
      res.writeHead(error.code === 'ENOENT' ? 404 : 500, {
        'Content-Type': 'text/plain; charset=utf-8',
        'X-Content-Type-Options': 'nosniff'
      }).end('Not found');
      return;
    }
    res.writeHead(200, {
      'Content-Type': types[path.extname(target)] || 'application/octet-stream',
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'no-cache'
    });
    res.end(req.method === 'HEAD' ? undefined : data);
  });
});

const port = Number(process.env.PORT || 3000);
server.listen(port, '0.0.0.0', () => console.log(`Mercantil site listening on 0.0.0.0:${port}`));
