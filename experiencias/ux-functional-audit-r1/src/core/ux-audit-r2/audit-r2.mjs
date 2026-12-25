import {executar as aria_names} from './motors/aria_names/motor.mjs';
import {executar as dom_access} from './motors/dom_access/motor.mjs';
import {executar as layout_live} from './motors/layout_live/motor.mjs';
import {executar as transicoes} from './motors/transicoes/motor.mjs';
import {executar as proveniencia} from './motors/proveniencia/motor.mjs';
import {executar as capacidade} from './motors/capacidade/motor.mjs';
import {auditar as r1} from '../ux-audit/audit.mjs';
const motors={dom_access,layout_live,transicoes,proveniencia,capacidade,aria_names};
export function auditarR2(snapshot,evidence){const baseline=r1(snapshot),results=Object.fromEntries(Object.entries(motors).map(([n,fn])=>[n,fn({evidence})]));const findings=Object.entries(results).flatMap(([motor,r])=>(r.findings??[]).map(f=>({motor,...f})));return {schema:'rip-ux-r2/1',baseline,results,findings,counts:{observado:findings.filter(x=>x.status==='observado').length,nao_verificavel:findings.filter(x=>x.status==='nao_verificavel').length},decision:'revisão técnica; não promoção automática'};}


