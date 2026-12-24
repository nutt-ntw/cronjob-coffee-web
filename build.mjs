/** Rebuild the single-file copy. The regular site needs no build step. */
import {readFileSync, writeFileSync, mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname, join} from 'node:path';
const base = dirname(fileURLToPath(import.meta.url));
const read = name => readFileSync(join(base,name),'utf8');
const data = (name, type) => 'data:'+type+';base64,'+readFileSync(join(base,name)).toString('base64');
const folder = join(base,'dist');
mkdirSync(folder,{recursive:true});

let page = read('index.html').replace(/^\s*<link rel="preload"[^>]*>/gm,'');
const css = read('style.css').replace(/url\((assets\/fonts\/[\w-]+\.woff2)\)/g,
  (_,path) => 'url('+data(path,'font/woff2')+')');
const licenses = ['mono','noto-thai','nunito'].map(f=>read('assets/fonts/LICENSE-'+f+'.txt')).join('\n');
const bundle = [];
page = page.replace('<link rel="stylesheet" href="style.css">',()=>'<style>\n'+css+'\n</style>')
  .replace(/^[ \t]*<script defer src="([\w-]+\.js)"><\/script>\r?\n/gm,(_,name)=>{
    bundle.push(read(name));
    return '';
  })
  .replace(/(src|href)="(assets\/[\w-]+\.webp)"/g,(_,attr,name)=>attr+'="'+data(name,'image/webp')+'"')
  .replace('assets/icon.svg',()=>data('assets/icon.svg','image/svg+xml'))
  .replace('</body>',()=>'<script>\n'+bundle.join('\n')+'\n</script>\n<!--\n'+licenses+'\n-->\n</body>');
if (/(?:src|href)="(?!#|data:)|url\(assets\//.test(page)) throw new Error('Unbundled asset');
writeFileSync(join(folder,'CronJob-Coffee.html'),page);
console.log('dist/CronJob-Coffee.html',Buffer.byteLength(page),'bytes');
