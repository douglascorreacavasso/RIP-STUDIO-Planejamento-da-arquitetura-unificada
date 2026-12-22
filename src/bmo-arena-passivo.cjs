
"use strict";
const {createHash,timingSafeEqual}=require("node:crypto");
const HEX=/^[a-f0-9]{64}$/;
/** Passive only: caller supplies the trusted contract and the existing arena.julgar function.
 * expectedSha256 must come from trusted local transport, never from the scenario/result.
 * Content digest checks integrity, not a digital signature or attestation of origin.
 */
function avaliarEnvelopeBmo(scenarioText, resultText, {expectedSha256,contract,judge}={}){
 if(typeof scenarioText!=="string"||typeof resultText!=="string"||
    Buffer.byteLength(scenarioText,"utf8")>32768||Buffer.byteLength(resultText,"utf8")>32768||
    typeof expectedSha256!=="string"||!HEX.test(expectedSha256)||
    !contract||typeof contract.toArenaReport!=="function"||typeof judge!=="function")
  throw new TypeError("Contrato passivo, tamanhos e hash esperado invalidados");
 const digest=createHash("sha256").update(resultText,"utf8").digest("hex");
 if(!timingSafeEqual(Buffer.from(expectedSha256,"hex"),Buffer.from(digest,"hex")))throw new Error("Digest divergente do retorno do simulador virtual");
 return {digest,resultado:contract.toArenaReport(resultText,judge,scenarioText),modo:"virtual-passivo",executouProcesso:false};
}
module.exports={avaliarEnvelopeBmo};
