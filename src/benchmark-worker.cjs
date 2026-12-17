"use strict";
const {parentPort,workerData}=require("node:worker_threads");
const B=require("./core/benchmark.js");
(async()=>{const report=await B.run(workerData.graph,workerData.options);parentPort.postMessage(report);})().catch(()=>{process.exitCode=1;});
