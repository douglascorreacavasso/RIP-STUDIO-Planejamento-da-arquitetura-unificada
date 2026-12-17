"use strict";
const assert=require("node:assert/strict");
const {spawn}=require("node:child_process");
const {randomBytes}=require("node:crypto");
const {join}=require("node:path");
const {otaRegions}=require("../src/core/perception-client.cjs");
(async()=>{
 const token=randomBytes(32).toString("base64url"),root=join(process.env.PERCEPTION_FIXTURES,"ota");
 const proc=spawn("python",["-m","ota.perception_sdk"],{cwd:root,env:{...process.env,PYTHONPATH:root,PERCEPTION_API_TOKEN:token},stdio:"inherit"});
 try{
  const png=process.env.TEST_PNG;
  let result;
  for(let i=0;i<40;i++){try{result=await otaRegions(png,token);break;}catch{await new Promise(r=>setTimeout(r,250));}}
  assert.equal(result?.schema,"ota.ui-regions.v1");
  assert.ok(result.regions.length>=1);
  await assert.rejects(otaRegions(png,"z".repeat(40)));
  console.log("PASS: RIP Node client + real OTA engine");
 }finally{proc.kill();}
})().catch(e=>{console.error(e.message);process.exitCode=1;});
