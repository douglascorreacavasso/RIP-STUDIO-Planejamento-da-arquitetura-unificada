"use strict";const fs=require("fs"),crypto=require("crypto"),path=require("path");
const pin="3f0eef1d3c7d85c0a2fa1c27f666393ab133776a59ce711dbbf24a36486eb9f3",raw=fs.readFileSync(path.join(__dirname,"REGRA-JANELA-UX-WIN-01.json"));
if(crypto.createHash("sha256").update(raw).digest("hex")!==pin)throw Error("UX-WIN-01: regra fixa adulterada");
const rule=Object.freeze(JSON.parse(raw));
function gate(proof,feedback){if(!proof||feedback?.removeRule===true||feedback?.overrideMandatory===true)throw Error("UX-WIN-01: regra obrigatória");
const t=proof.native,d=proof.dom;if(!t||!d||t.border!=="None"||d.header!==1||d.controls!==3||!d.bridge||!d.visible||d.right<0||d.right>22||!proof.visualInspection||proof.visualInspection.brandCount!==1||proof.visualInspection.duplicateIcon!==false||proof.visualInspection.visibleVersion!==false||proof.visualInspection.whiteTitlebar!==false||!t.regionTopCorners||!t.regionBottomSquare||!Array.isArray(t.min)||t.min.some(x=>x<=0)||feedback?.whiteTitlebar===true||feedback?.duplicateHeader===true)throw Error("UX-WIN-01: violação de janela");
return {ok:true,id:rule.id,sha:pin};}
module.exports={gate,rule,sha:pin};
