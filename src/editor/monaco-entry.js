import * as monaco from "monaco-editor";
globalThis.MonacoEnvironment={getWorker(_id,label){const base=label==="typescript"||label==="javascript"?"ts":label==="json"?"json":label==="css"||label==="scss"||label==="less"?"css":label==="html"||label==="handlebars"||label==="razor"?"html":"editor";return new Worker(new URL("./vendor/"+base+".worker.js",location.href));}};
globalThis.RIPMonaco=monaco;
