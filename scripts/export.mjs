import {
  copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync,
  renameSync, rmSync, writeFileSync
} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

function routeOffline() {
  const pages = [...document.querySelectorAll('.screen')];
  const home = document.getElementById('home');
  let active = null;
  function route() {
    const hash = location.hash.slice(1);
    const target = document.getElementById(hash) || home;
    const screen = target.closest('.screen') || home;
    for (const p of pages) p.hidden = p !== screen;
    document.title = screen.querySelector('h1').textContent + ' · Foldkit';
    if (active && active !== screen) {
      const heading = screen.querySelector('h1');
      heading.tabIndex = -1;
      heading.focus({preventScroll:true});
    }
    active = screen;
    if (hash) requestAnimationFrame(() => target.scrollIntoView({block:'start'}));
  }
  window.addEventListener('hashchange',route);
  route();
}

function buildScript() {
  const root = fileURLToPath(new URL('../', import.meta.url));
  const apps = {rowdiff:'RowDiff', weekcal:'WeekCal', splittab:'SplitTab'};
  const output = join(root,'dist');
  const read = path => readFileSync(join(root,path),'utf8');
  function bodyOf(file) {
    const html = read(file);
    const match = /<body>([\s\S]*?)<\/body>/i.exec(html);
    if (!match) throw Error('Missing body in ' + file);
    return match[1].replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'').trim();
  }
  function makeOffline(path) {
    const bodies = [bodyOf('index.html')];
    for (const app of Object.keys(apps)) {
      bodies[0] = bodies[0].replaceAll(`href="${app}/index.html"`,`href="#${app}"`);
      bodies.push(bodyOf(app+'/index.html')
        .replace('<section class="screen','<section hidden class="screen')
        .replaceAll('../index.html#catalog','#catalog')
        .replaceAll('../index.html','#home'));
    }
    const scripts = ['assets/browser.js', ...Object.keys(apps).map(s=>s+'/core.js'),'assets/home.js',...Object.keys(apps).map(s=>s+'/ui.js')];
    const code = scripts.map(read).join('\n');
    const scriptTag = source => '<script>\n' + source.replace(/<\/script/gi,'<\\/script') + '\n</script>';
    const html = [
      '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">',
      '<meta name="viewport" content="width=device-width,initial-scale=1">',
      '<meta name="theme-color" content="#f4f5ef"><title>折页工具箱 · Foldkit</title>',
      '<style>',read('assets/base.css'),'</style></head><body>',...bodies,
      scriptTag(code),scriptTag('('+routeOffline.toString()+')();'),'</body></html>\n'
    ];
    writeFileSync(path,html.join('\n'));
  }
  function makeStandalone(folder, slug, name) {
    const target = join(folder,slug);
    cpSync(join(root,slug),target,{recursive:true});
    mkdirSync(join(target,'assets'),{recursive:true});
    for (const file of ['base.css','browser.js']) {
      copyFileSync(join(root,'assets',file),join(target,'assets',file));
    }
    const html = read(slug+'/index.html')
      .replaceAll('../assets/','assets/')
      .replace('href="../index.html" aria-label="折页工具箱首页"',`href="#${slug}" aria-label="${name} 首页"`)
      .replace('<a class="home-link" href="../index.html#catalog">工具目录</a>',`<span class="project-name">${name}</span>`);
    writeFileSync(join(target,'index.html'),html);
    const packageInfo = {name:slug,version:'1.0.0',private:true,scripts:{test:'node --test test/core.test.cjs'},engines:{node:'>=22'}};
    writeFileSync(join(target,'package.json'),JSON.stringify(packageInfo,null,2)+'\n');
    writeFileSync(join(target,'.nojekyll'),'');
    copyFileSync(join(root,'.gitignore'),join(target,'.gitignore'));
    cpSync(join(root,'.github'),join(target,'.github'),{recursive:true});
  }

  // Stage complete outputs before replacing the last successful build.
  const stage = mkdtempSync(join(root,'.foldkit-build-'));
  const next = join(stage,'next'), prior = join(stage,'prior');
  try {
    mkdirSync(join(next,'standalone'),{recursive:true});
    makeOffline(join(next,'foldkit-demo.html'));
    for (const [slug,name] of Object.entries(apps)) makeStandalone(join(next,'standalone'),slug,name);
    writeFileSync(join(next,'.foldkit-output'),'Foldkit generated output\n');
    if (existsSync(output)) {
      if (!existsSync(join(output,'.foldkit-output'))) throw Error('dist 已存在且含有其他内容，请改名后重新运行。');
      renameSync(output,prior);
    }
    try {
      renameSync(next,output);
    } catch (error) {
      if (existsSync(prior) && !existsSync(output)) renameSync(prior,output);
      throw error;
    }
    console.log('已生成 dist/foldkit-demo.html 和三份独立仓库。');
  } finally {
    rmSync(stage,{recursive:true,force:true});
  }
}

buildScript();
