import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const backup=readFileSync(new URL('../js/landa-local-backups.js',import.meta.url),'utf8');

test('discontinued Control Center is not loaded by LANDA',()=>{
 assert.doesNotMatch(html,/<script[^>]+src=["']\.\/js\/landa-control-center\.js/);
 assert.doesNotMatch(html,/id=["']landaControlCenter["']/);
});
test('supplier-submitted invoices still need owner approval in the normal invoice view',()=>{
 assert.match(html,/data-approve-supplier-invoice=/);
 assert.match(html,/function approveSupplierInvoice\(id\)/);
 assert.match(html,/i\.submittedAt&&i\.reviewStatus!=='approved'/);
 assert.match(html,/if\(i\.submittedAt&&i\.reviewStatus!=='approved'\)/);
 assert.match(html,/askConfirm\('Проверил накладную/);
});
test('owner approval preserves finance/cash and records an audit event',()=>{
 const start=html.indexOf('function approveSupplierInvoice(id){');
 const end=html.indexOf('function chargeCdek(id){',start);
 assert.ok(start>=0&&end>start);
 const source=html.slice(start,end);
 assert.match(source,/type:'review'/);
 assert.match(source,/reviewStatus='approved'/);
 assert.match(source,/if\(!saveOps\(\)\)/);
 assert.doesNotMatch(source,/ops\.cash\s*=|ops\.payments\s*=/);
});
test('financial device backups keep working without Control Center',()=>{
 assert.match(html,/id="lcMakeBackup"/);
 assert.match(html,/id="lcListBackups"/);
 assert.match(html,/src="\.\/js\/landa-local-backups\.js"/);
 assert.doesNotMatch(backup,/if\(!\$\('lcMakeBackup'\)\)return/);
 assert.match(backup,/window\.addEventListener\('landa:data-changed'/);
 assert.match(backup,/ensureInitialBackup\(\)/);
});
