import { mkdir, copyFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const backend = new URL(process.env.BACKEND_URL || (() => {
  throw new Error('Set BACKEND_URL to the HTTPS origin of your Flask deployment.');
})());
if (backend.protocol !== 'https:' || backend.href !== backend.origin + '/') {
  throw new Error('BACKEND_URL must be an HTTPS origin without credentials, path or query.');
}
const output = 'dist';
await mkdir(output, { recursive: true });
for (const file of ['index.html', 'login.html', 'register.html', 'manifest.json', 'sw.js']) {
  await copyFile(file, path.join(output, file));
}
for (const [directory, extension] of Object.entries({css: '.css', js: '.js', icons: '.png', visualizations: '.png'})) {
  await mkdir(path.join(output, directory), { recursive: true });
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (entry.isFile() && !entry.name.startsWith('.') && entry.name.endsWith(extension)) {
      await copyFile(path.join(directory, entry.name), path.join(output, directory, entry.name));
    }
  }
}
const routes = ['/api/*', '/logout', '/', '/index.html'];
const rules = routes.map(route => {
  const target = route === '/api/*' ? '/api/:splat' : route;
  return route + ' ' + backend.origin + target + ' 200!';
});
rules.push('/login /login.html 200', '/register /register.html 200');
await writeFile(path.join(output, '_redirects'), rules.join('\n') + '\n');
