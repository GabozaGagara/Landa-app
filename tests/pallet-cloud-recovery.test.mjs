import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {palletCreate,palletEmpty,palletMergeArchives} from '../js/landa-pallet-core.mjs';

const make=(id,name)=>palletCreate(palletEmpty(),id,'2026-11-30T12:00:00Z',name);
test('phone-only November 30 intake is safely added alongside existing cloud archive',()=>{
 const old=make('pallet-nov26','Приёмка 26.11.2026');
 const mobile=make('pallet-nov30','Приёмка 30.11.2026');
 const before=structuredClone(old);
 const result=palletMergeArchives(old,mobile);
 assert.equal(result.added,1);
 assert.deepEqual(result.conflicts,[]);
 assert.equal(result.book.sessions.length,2);
 assert.deepEqual(result.book.sessions[0],old.sessions[0]);
 assert.deepEqual(old,before);
 assert.equal(result.book.sessions[1].name,'Приёмка 30.11.2026');
});
test('re-importing identical phone archive does not create duplicates',()=>{
 const d=make('pallet-nov30','Приёмка 30.11.2026');
 const result=palletMergeArchives(d,d);
 assert.equal(result.added,0);
 assert.equal(result.unchanged,1);
 assert.equal(result.book.sessions.length,1);
});
test('two versions of the same session are NOT silently overwritten',()=>{
 const local=make('pallet-nov30','Приёмка 30.11.2026');
 const incoming=make('pallet-nov30','Исправленная приёмка 30.11.2026');
 const result=palletMergeArchives(local,incoming);
 assert.equal(result.added,0);
 assert.equal(result.conflicts.length,1);
 assert.deepEqual(result.book,local);
});
test('new sessions are imported even if an old one conflicts; conflicting sessions remain unchanged',()=>{
 const existing=make('old','Старая'),newSessions=make('old','Изменённая старая');
 newSessions.sessions.push(make('new','Приёмка 30.11.2026').sessions[0]);
 const result=palletMergeArchives(existing,newSessions);
 assert.equal(result.added,1);
 assert.equal(result.conflicts.length,1);
 assert.equal(result.book.sessions[0].name,'Старая');
 assert.equal(result.book.sessions[1].name,'Приёмка 30.11.2026');
});
test('pallet dialog reports unverified local edits and supports explicit cloud check',()=>{
 const ui=readFileSync(new URL('../js/landa-pallet-ui.mjs',import.meta.url),'utf8');
 const sync=readFileSync(new URL('../js/landa-aux-sync.mjs',import.meta.url),'utf8');
 assert.match(ui,/plSyncStatus/);
 assert.match(ui,/plCloudCheck/);
 assert.match(ui,/palletMergeArchives\(book,data\)/);
 assert.match(ui,/Если|Приёмки сохранены на устройстве/);
 assert.match(sync,/checkPallets/);
 assert.match(sync,/remoteSessions\[x\.id\]/);
 assert.match(sync,/await getCloud\(cfg\)/);
 assert.match(sync,/const verified=await getCloud\(cfg\)/);
 assert.match(sync,/document\.addEventListener\('close',\(\)=>schedule\(700\),true\)/);
});
