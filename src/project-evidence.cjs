'use strict'
const fs=require('fs'),p=require('path'),crypto=require('crypto')
const SCHEMA='rip.project-evidence.v1', ID=/^[a-z0-9][a-z0-9-]{2,79}$/, MAX=1000
const pathOf=app=>p.join(app.getPath('userData'),'project-evidence-v1.json')
const fields=['schema','projectId','eventId','status','verdict','commit','proofSha256','scope','provenance'].sort()
function normalize(input){
 if(!input||Object.getPrototypeOf(input)!==Object.prototype||Object.keys(input).sort().join('|')!==fields.join('|'))throw Error('Invalid evidence fields')
 const {schema,projectId,eventId,status,verdict,commit,proofSha256,scope,provenance}=input
 if(schema!==SCHEMA||typeof projectId!=='string'||!ID.test(projectId)||typeof eventId!=='string'||!ID.test(eventId)||status!=='external-verified'||!['rejected','approved-limited'].includes(verdict)||typeof commit!=='string'||!/^[a-f0-9]{40}$/.test(commit)||typeof proofSha256!=='string'||!/^[a-f0-9]{64}$/.test(proofSha256)||!['synthetic','local-authorized-aggregate','source-only'].includes(scope)||provenance!=='operator-verified-public-commit')throw Error('Invalid evidence metadata')
 const expected='event-'+crypto.createHash('sha256').update(projectId+'|'+commit+'|'+proofSha256).digest('hex')
 if(eventId!==expected)throw Error('Evidence ID must bind project and proof')
 return {schema,projectId,eventId,status,verdict,commit,proofSha256,scope,provenance}
}
function read(app,projects){
 const file=pathOf(app); if(!fs.existsSync(file))return []
 if(fs.statSync(file).size>1024*1024)throw Error('Evidence registry too large')
 const doc=JSON.parse(fs.readFileSync(file,'utf8')), seen=new Set()
 if(!doc||Object.keys(doc).sort().join('|')!=='events|schema'||doc.schema!==SCHEMA||!Array.isArray(doc.events)||doc.events.length>MAX)throw Error('Invalid evidence registry')
 return doc.events.map(e=>{const v=normalize(e);if(seen.has(v.eventId)||!projects.some(r=>r.id===v.projectId))throw Error('Orphan or duplicate evidence');seen.add(v.eventId);return v})
}
function add(app,projects,input){
 const event=normalize(input)
 if(!projects.some(r=>r.id===event.projectId))throw Error('Project not registered')
 const file=pathOf(app),lock=file+'.lock';fs.mkdirSync(p.dirname(file),{recursive:true})
 // Exclusive lock: reject concurrent writer; never remove another process's lock.
 const fd=fs.openSync(lock,'wx')
 try{
  const rows=read(app,projects),prior=rows.find(v=>v.eventId===event.eventId)
  if(prior){if(JSON.stringify(prior)!==JSON.stringify(event))throw Error('Evidence ID conflict');return {added:false,event:prior}}
  if(rows.length>=MAX)throw Error('Evidence limit')
  const temp=file+'.'+crypto.randomUUID()+'.tmp'
  try{fs.writeFileSync(temp,JSON.stringify({schema:SCHEMA,events:[...rows,event]},null,2),{flag:'wx'});fs.renameSync(temp,file)}catch(e){if(fs.existsSync(temp))fs.unlinkSync(temp);throw e}
  return {added:true,event}
 }finally{fs.closeSync(fd);fs.unlinkSync(lock)}
}
module.exports={SCHEMA,normalize,read,add}
