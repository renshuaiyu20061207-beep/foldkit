'use strict';
window.FoldUI = (function browserTools(){
  function el(tag, cls = '', text = '') { const e=document.createElement(tag); if(cls) e.className=cls; e.textContent=text; return e; }
  function option(label, value){ return new Option(label, value); }
  function notice(node, message = '', error = false) { node.textContent=message; node.classList.toggle('error',error); }
  function download(name, data, type) {
    const url=URL.createObjectURL(new Blob([data],{type}));
    const a=document.createElement('a'); a.href=url; a.download=name; document.body.append(a); a.click(); a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),60000);
  }
  function newId() {
    const bytes=crypto.getRandomValues(new Uint8Array(12));
    return Array.from(bytes,x=>x.toString(16).padStart(2,'0')).join('');
  }
  function key(name) { return 'foldkit:v1:' + location.pathname + ':' + name; }
  function load(name) {
    const raw=localStorage.getItem(key(name));
    return raw===null ? null : JSON.parse(raw);
  }
  function save(name, data) {
    try { localStorage.setItem(key(name),JSON.stringify(data)); return true; }
    catch { return false; }
  }
  function small(label, action, description) {
    const b=el('button','mini-btn',label); b.type='button';
    if(description) b.setAttribute('aria-label',description);
    b.addEventListener('click',action); return b;
  }
  return {el,option,notice,download,newId,load,save,small};
})();
