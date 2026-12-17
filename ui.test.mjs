import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {generateClaims,filterClaims,summarize} from './analytics.mjs';

test('entry module renders initial data and rerenders on filter and reset',async t=>{
  const html=await readFile(new URL('./index.html',import.meta.url),'utf8');
  class Element {
    constructor(tag='') {this.tag=tag;this.style={};this.event={};this.children=[];this.value='';}
    append(...items){this.children.push(...items);}
    replaceChildren(...items){this.children=items;}
    add(item){this.append(item);}
    addEventListener(name,handler){this.event[name]=handler;}
    setAttribute(name,value){this[name]=value;}
  }
  const ids=Object.fromEntries([...html.matchAll(/\bid="([^"]+)"/g)].map(m=>[m[1],new Element()]));
  const original={};
  const globals={
    document:{getElementById:id=>ids[id],createElement:tag=>new Element(tag)},
    Option:class {constructor(text,value){this.text=text;this.value=value;}},
    FormData:class { *[Symbol.iterator](){for(const id of ['month','payer','service']) yield [id,ids[id].value];}}
  };
  for(const [key,value] of Object.entries(globals)){original[key]=globalThis[key];globalThis[key]=value;}
  t.after(()=>Object.assign(globalThis,original));

  const modulePath=html.match(/<script\b[^>]*\bsrc="([^"]+)"/)?.[1];
  assert.equal(modulePath,'app.mjs');
  await import(new URL(modulePath,import.meta.url));
  assert.equal(ids.submitted.textContent,'981');
  assert.equal(ids.payers.children.length,4);

  ids.month.value='2026-03';
  ids.service.value='Imaging';
  ids.filters.event.change();
  const expected=summarize(filterClaims(generateClaims(),{month:'2026-03',service:'Imaging'}));
  assert.equal(ids.submitted.textContent,String(expected.submitted));
  assert.equal(ids['rate-note'].textContent,expected.denied+' denied ÷ '+expected.adjudicated+' adjudicated');

  ids.month.value='';
  ids.service.value='';
  ids.filters.event.reset();
  await Promise.resolve();
  assert.equal(ids.submitted.textContent,'981');
});
