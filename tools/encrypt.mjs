// Шифрует два PDF-билета для публикации.
// Использование: node tools/encrypt.mjs <билет1.pdf> <билет2.pdf>
// Ключ хранится в private/key.txt (в git не попадает) и вставляется в ссылку после #k=
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { webcrypto } from 'node:crypto';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const files = process.argv.slice(2);
if (files.length !== 2) {
  console.error('Использование: node tools/encrypt.mjs <билет1.pdf> <билет2.pdf>');
  process.exit(1);
}

mkdirSync(path.join(root, 'private'), { recursive: true });
mkdirSync(path.join(root, 'tickets'), { recursive: true });

const keyPath = path.join(root, 'private', 'key.txt');
const keyB64 = existsSync(keyPath)
  ? readFileSync(keyPath, 'utf8').trim()
  : Buffer.from(webcrypto.getRandomValues(new Uint8Array(32))).toString('base64url');
writeFileSync(keyPath, keyB64);

const key = await webcrypto.subtle.importKey('raw', Buffer.from(keyB64, 'base64url'), 'AES-GCM', false, ['encrypt']);

for (const [i, f] of files.entries()) {
  const iv = webcrypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await webcrypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, readFileSync(f)));
  const out = path.join(root, 'tickets', `ticket${i + 1}.bin`);
  writeFileSync(out, Buffer.concat([iv, ct]));
  console.log(`${f} -> tickets/ticket${i + 1}.bin`);
}
console.log(`\nДобавьте к ссылке: #k=${keyB64}`);
