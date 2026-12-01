import { mkdir, writeFile } from 'node:fs/promises';
import { build } from 'vite';

const { output } = await build({
  configFile: false,
  build: { write: false, assetsInlineLimit: path => path.endsWith('.glb') || undefined, rollupOptions: { output: { inlineDynamicImports: true } } },
});
const html = output.find((file) => file.fileName === 'index.html')?.source;
const script = output.find((file) => file.type === 'chunk' && file.isEntry);
const style = output.find((file) => file.type === 'asset' && file.fileName.endsWith('.css'));

if (
  typeof html !== 'string' || !script || typeof style?.source !== 'string'
  || output.length !== 3 || script.imports.length || script.dynamicImports.length
  || !html.includes(`src="/${script.fileName}"`) || !html.includes(`href="/${style.fileName}"`)
) {
  throw new Error('The offline build requires one self-contained script and stylesheet.');
}

const standalone = html
  .replace(/<script\b[^>]*\bsrc="[^"]+"[^>]*><\/script>/, () => {
    const code = script.code.replace(/<\/script/gi, '<\\/script');
    return `<script type="module">\n${code}\n</script>`;
  })
  .replace(/<link\b[^>]*\brel="stylesheet"[^>]*>/, () => {
    return `<style>\n${style.source}\n</style>`;
  });

const directory = new URL('../offline/', import.meta.url);
await mkdir(directory, { recursive: true });
await writeFile(new URL('index.html', directory), standalone);
console.log('Created offline/index.html');
