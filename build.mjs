import { readFile, writeFile, mkdir, readdir, lstat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.dirname(fileURLToPath(import.meta.url));
const output = path.join(root, 'dist');
const files = ['index.html','styles.css','model.js','data.js','app.js','app.webmanifest','icon.svg'];
await mkdir(output, {recursive:true});
if ((await lstat(output)).isSymbolicLink()) throw new Error('Refusing linked output directory');
const existing = await readdir(output);
if (existing.some(name=>![...files,'.nojekyll'].includes(name))) throw new Error('Unexpected output file. Review dist before building.');
for (const name of files) {
  const source = path.join(root,name), destination = path.join(output,name);
  if (!(await lstat(source)).isFile() || (await lstat(source)).isSymbolicLink()) throw new Error(`Not a regular source: ${name}`);
  try { if ((await lstat(destination)).isSymbolicLink()) throw new Error(`Linked destination: ${name}`); }
  catch (error) { if(error.code!=='ENOENT') throw error; }
  await writeFile(destination,await readFile(source));
}
await writeFile(path.join(output,'.nojekyll'),'');
console.log(`Static build ready: ${files.length+1} allowlisted files in dist/`);
