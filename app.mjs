import {MONTHS,PAYERS,SERVICES,generateClaims,filterClaims,summarize,reasons,byPayer,csv} from './analytics.mjs';

const el = id => document.getElementById(id);
const source = generateClaims();
const filter = el('filters');
const integer = new Intl.NumberFormat('en-US');
const percent = new Intl.NumberFormat('en-US',{style:'percent',maximumFractionDigits:1});
const dollars = new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0});
const monthFormat = new Intl.DateTimeFormat('en-US',{month:'long',timeZone:'UTC'});
const rateText = value => value === null ? '—' : percent.format(value);
let matched = source;

function initOptions(id, all, options, label = x => x){
  const select = el(id);
  select.replaceChildren(new Option(all,''));
  for(const option of options) select.add(new Option(label(option),option));
}

function textElement(tag, text, className = '') {
  const node = document.createElement(tag);
  if(className) node.className = className;
  if(text) node.textContent = text;
  return node;
}

function renderReasons(rows){
  const list = el('reasons');
  list.replaceChildren();
  const ranked = reasons(rows);
  if(!ranked.length){list.append(textElement('p','No initial denials match these filters.'));return;}
  for(const reason of ranked){
    const row = textElement('div','','bar-item');
    const meta = textElement('div','','bar-meta');
    meta.append(textElement('span',reason.name),
      textElement('span',integer.format(reason.count)+' · '+percent.format(reason.share)));
    const track = textElement('div','','track');
    track.setAttribute('aria-hidden','true');
    const fill = textElement('div','','fill');
    fill.style.width = String(reason.share * 100) + '%';
    track.append(fill);
    row.append(meta,track);
    list.append(row);
  }
}

function renderPayers(rows){
  const tbody = el('payers');
  tbody.replaceChildren();
  const grouped = byPayer(rows);
  if(!grouped.length){
    const tr = textElement('tr');
    const empty = textElement('td','No matching claims.');
    empty.colSpan=4; tr.append(empty); tbody.append(tr);
    return;
  }
  for(const row of grouped){
    const tr = textElement('tr');
    const name = textElement('th',row.payer);
    name.scope = 'row';
    tr.append(name,textElement('td',integer.format(row.adjudicated)),
      textElement('td',integer.format(row.denied)),textElement('td',rateText(row.rate)));
    tbody.append(tr);
  }
}

function render(){
  matched = filterClaims(source,Object.fromEntries(new FormData(filter)));
  const s = summarize(matched);
  el('results').textContent = integer.format(s.submitted) + ' of ' + integer.format(source.length) + ' synthetic claims shown.';
  el('submitted').textContent = integer.format(s.submitted);
  el('adjudicated').textContent = integer.format(s.adjudicated);
  el('rate').textContent = rateText(s.rate);
  el('amount').textContent = dollars.format(s.billedCents / 100);
  el('rate-note').textContent = s.adjudicated ?
    integer.format(s.denied) + ' denied ÷ ' + integer.format(s.adjudicated) + ' adjudicated' :
    'No adjudicated claims in this view';
  renderReasons(matched);
  renderPayers(matched);
  el('export').disabled = !matched.length;
}

initOptions('month','All months',MONTHS,x=>monthFormat.format(new Date(x+'-01T00:00:00Z')));
initOptions('payer','All payers',PAYERS);
initOptions('service','All service lines',SERVICES);
filter.addEventListener('change',render);
filter.addEventListener('submit',event=>event.preventDefault());
filter.addEventListener('reset',()=>queueMicrotask(render));
el('export').addEventListener('click',()=>{
  const url = URL.createObjectURL(new Blob([csv(matched)],{type:'text/csv;charset=utf-8'}));
  const link = document.createElement('a');link.href=url;link.download='synthetic-claims.csv';
  document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
});
render();
