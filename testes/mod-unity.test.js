"use strict";
/* Testes do leitor de metadados .NET (core/dotnet-meta.js) e do gerador de mods Unity (core/mod-unity.js). */
const fs=require("node:fs"),path=require("node:path");
const Meta=require("../src/core/dotnet-meta.js")(),Mod=require("../src/core/mod-unity.js")(),LG=require("../src/core/learning-graph.js")();
const rows=[];const test=(name,fn)=>{try{if(fn()!==true)throw Error("resultado inesperado");rows.push({name,ok:true});}catch(e){rows.push({name,ok:false,error:String(e.message)});}};
const reject=fn=>{try{fn();return false;}catch{return true;}};
/* leitor: BepInEx.dll (licença MIT, em testes/fixtures) */
const fx=path.join(__dirname,"fixtures","BepInEx.dll");
const bm=Meta.read(fs.readFileSync(fx));
test("lê assembly real (BepInEx.dll)",()=>bm.schema==="rip-dotnet-classes/1"&&bm.counts.types>20);
const bup=Meta.find(bm,"BaseUnityPlugin")[0];
test("classe BaseUnityPlugin com herança",()=>bup&&bup.extends==="MonoBehaviour"&&bup.abstract===true);
test("propriedades viram métodos get_ com tipo de retorno",()=>bup.methods.some(m=>m.name==="get_Logger"&&m.ret==="ManualLogSource"));
const pa=Meta.find(bm,"BepInPlugin")[0];
test("campos/propriedades do atributo BepInPlugin",()=>pa&&pa.methods.some(m=>m.name===".ctor"&&m.params.join()==="string,string,string"));
test("describe gera texto legível",()=>Meta.describe(bup).startsWith("BaseUnityPlugin : MonoBehaviour"));
test("arquivo que não é PE rejeitado",()=>reject(()=>Meta.read(new Uint8Array(1024))));
test("PE nativo sem CLI rejeitado",()=>{const b=Buffer.alloc(1024);b.write("MZ");b.writeUInt32LE(0x80,0x3c);b.writeUInt32LE(0x4550,0x80);b.writeUInt16LE(0,0x86);b.writeUInt16LE(0xf0,0x94);b.writeUInt16LE(0x20b,0x98);return reject(()=>Meta.read(b));});
/* gerador: mapa sintético no formato do leitor, com a forma do padrão (banco, ficha, desbloqueio, menu) */
const F=(name,type,o={})=>({name,type,access:o.access||"public",static:!!o.static});
const Mm=(name,o={})=>({name,ret:o.ret||"void",params:o.params||[],access:o.access||"public",static:!!o.static});
const cls=(name,ext,fields,methods=[])=>({name,ns:"",extends:ext,public:true,nested:false,abstract:false,sealed:false,serializable:false,fields,methods});
const map={schema:"rip-dotnet-classes/1",counts:{types:9},classes:[
 cls("Catalogo","Object",[F("tudo","List<Peca>",{static:true}),F("porId","Dictionary<int,Peca>",{static:true}),F("base","List<Peca>",{static:true})],[Mm("Load",{static:true})]),
 cls("Bichos","Object",[F("todos","List<Bicho>",{static:true}),F("porId","Dictionary<int,Bicho>",{static:true})],[Mm("Load",{static:true})]),
 cls("Bicho","Object",[F("nome","string")]),
 cls("Peca","MonoBehaviour",[F("ficha","Ficha")]),
 cls("Ficha","Object",[F("id","int"),F("unlocked","bool"),F("cost","int"),F("icon","Sprite"),F("tipo","Tipo")],[Mm("get_name",{ret:"string"})]),
 cls("Tipo","Enum",[F("value__","int"),F("Armadilha","Tipo",{static:true}),F("Porta","Tipo",{static:true})]),
 cls("Armadilha","Peca",[F("modo","Modo"),F("especial","bool"),F("damage","int")],[Mm("OnTriggerEnter",{access:"protected",params:["Collider"]})]),
 cls("Porta","Peca",[F("open","bool")]),
 cls("Ser","WorldObject",[],[Mm("TakeDamage",{ret:"float",params:["float","Ser","bool"]}),Mm("get_isAlive",{ret:"bool"})]),
 cls("Heroi","Ser",[]),
 cls("Modo","Enum",[F("value__","int"),F("Espinho","Modo",{static:true}),F("Fogo","Modo",{static:true})]),
 cls("Pesquisa","MonoBehaviour",[F("unlockedPecas","List<Peca>"),F("unlockedPecaIDs","List<int>")],[Mm("Init"),Mm("Load")]),
 cls("Mapa","MonoBehaviour",[F("all","List<Peca>")],[Mm("Start")]),
 cls("MenuConstruir","MonoBehaviour",[F("allPecas","List<Peca>",{access:"private"})],[Mm("Start",{access:"protected"})])]};
const d=Mod.discover(map);
test("descobre o banco certo entre candidatos (ignora o sem ficha)",()=>d.registro.classe==="Catalogo"&&d.candidatos.length===2);
test("ficha com nome de preço diferente (cost)",()=>d.ficha.preco==="cost"&&d.ficha.icone==="icon"&&d.ficha.categoria==="tipo");
test("categorias do enum",()=>d.ficha.categorias.join()==="Armadilha,Porta");
test("desbloqueio com lista de ids e ganchos",()=>d.desbloqueio.classe==="Pesquisa"&&d.desbloqueio.ids==="unlockedPecaIDs"&&d.desbloqueio.ganchos.join()==="Init,Load");
test("menu é a classe de menu, nunca a lista do mapa",()=>d.menu.classe==="MenuConstruir"&&d.menu.acesso==="private");
test("subtipo com enum lido",()=>d.subtipos.find(s=>s.classe==="Armadilha").enums[0].valores.join()==="Espinho,Fogo");
const spec={slug:"teste-mod",titulo:"Teste",itens:[{id:910001,nome:"Caveirona",descricao:"armadilha",preco:2,icone:"c.png",visual:"caveira-tochas",categoria:"Armadilha",base:{tipo:"Armadilha",campo:"modo",valor:"Espinho",excluirSeVerdadeiro:["especial"]}}]};
const g=Mod.gerar(map,spec,{jogo:"C:\\Jogos\\X",dataDir:"X_Data",data:"2026-12-21",at:1700000000000});
const cs=g.arquivos["Plugin.cs"];
test("C# usa os nomes descobertos",()=>cs.includes("Catalogo.porId.Add(it.Id,g)")&&cs.includes("Catalogo.porId.ContainsKey(item.Id)")&&!cs.includes("Catalogo.porId[it.Id]=g")&&cs.includes("g.ficha.cost=it.Preco")&&cs.includes("g.ficha.unlocked=true"));
test("C# usa a lista principal descoberta (tudo), nunca 'all' fixo",()=>d.registro.principal==="tudo"&&cs.includes("Catalogo.tudo.Add(g)")&&cs.includes("foreach(var g in Catalogo.tudo)")&&!cs.includes("Catalogo.all"));
test("C# registra nas outras listas do banco",()=>cs.includes("if(Catalogo.base!=null&&!Catalogo.base.Contains(g)) Catalogo.base.Add(g);"));
test("C# entra depois do Load do banco",()=>cs.includes('[HarmonyPatch(typeof(Catalogo),"Load")]'));
test("C# libera no Init e no Load da pesquisa",()=>cs.includes('[HarmonyPatch(typeof(Pesquisa),"Init")]')&&cs.includes('[HarmonyPatch(typeof(Pesquisa),"Load")]')&&cs.includes("p.unlockedPecaIDs.Add"));
test("C# acessa lista privada do menu por Traverse",()=>cs.includes('Traverse.Create(__instance).Field("allPecas")'));
test("C# troca nome por get_name",()=>cs.includes('[HarmonyPatch(typeof(Ficha),"get_name")]'));
test("texto do usuário escapado no C#",()=>Mod.gerar(map,{...spec,titulo:'A "B" \\ C'},{}).arquivos["Plugin.cs"].includes('"A \\"B\\" \\\\ C"'));
test(".csproj aponta Managed e BepInEx (BepCore trocável)",()=>{const p=g.arquivos["RipMod.teste-mod.csproj"];return p.includes("X_Data\\Managed\\Assembly-CSharp.dll")&&p.includes("$(BepCore)\\0Harmony.dll")&&p.includes("<BepCore Condition=");});
test(".bat de verificação só compila (não copia para o jogo)",()=>{const b=g.arquivos["VERIFICAR_COMPILACAO.bat"];return b.includes("dotnet build")&&b.includes("BepCore")&&!b.includes("copy ");});
test(".bat com CRLF e cópia do ícone",()=>g.arquivos["COMPILAR_E_INSTALAR.bat"].includes("\r\n")&&g.arquivos["COMPILAR_E_INSTALAR.bat"].includes('copy /y "c.png"'));
test("aula com 10 passos citando o banco",()=>g.aula.passos.length===10&&g.aula.passos[0].includes("Catalogo"));
test("grafo aceito pelo grafo de aprendizado",()=>LG.restore(g.grafo).nodes.length===g.grafo.nodes.length);
test("id baixo rejeitado (colide com o jogo)",()=>reject(()=>Mod.gerar(map,{...spec,itens:[{...spec.itens[0],id:5}]})));
test("categoria inexistente rejeitada",()=>reject(()=>Mod.gerar(map,{...spec,itens:[{...spec.itens[0],categoria:"Nave"}]})));
test("valor-base inexistente rejeitado",()=>reject(()=>Mod.gerar(map,{...spec,itens:[{...spec.itens[0],base:{tipo:"Armadilha",campo:"modo",valor:"Gelo"}}]})));
test("tipo-base que não herda rejeitado",()=>reject(()=>Mod.gerar(map,{...spec,itens:[{...spec.itens[0],base:{tipo:"Bicho"}}]})));
test("ícone com caminho rejeitado",()=>reject(()=>Mod.gerar(map,{...spec,itens:[{...spec.itens[0],icone:"..\\x.png"}]})));
test("ids repetidos rejeitados",()=>reject(()=>Mod.gerar(map,{...spec,itens:[spec.itens[0],spec.itens[0]]})));
test("jogo sem padrão de catálogo explica o motivo",()=>{try{Mod.discover({schema:"rip-dotnet-classes/1",classes:[cls("A","Object",[])]});return false;}catch(e){return /banco de itens/.test(e.message);}});
const comp={tipo:"morder-se-demorar",tempoLimite:2.5,recarga:3,multiplicadorDano:3,alvo:{classe:"Heroi",tag:"Hero"}};
const sp2={slug:"teste-mod",titulo:"Teste",itens:[{...spec.itens[0],visual:"caveira-boca",mundo:"f.png",mundoAberta:"a.png",comportamento:comp},{id:910002,nome:"Porta do Ás",descricao:"carta",preco:2,icone:"p.png",visual:"carta-porta",categoria:"Porta",base:{tipo:"Porta"}}]};
const g2=Mod.gerar(map,sp2,{});const c2=g2.arquivos["Plugin.cs"];
test("Caveirona: disparo original desligado só para itens com comportamento",()=>c2.includes('[HarmonyPatch(typeof(Armadilha),"OnTriggerEnter")]')&&c2.includes("it.Comportamento.Length>0"));
test("Caveirona: dano pela classe-alvo com a mesma chamada do jogo",()=>c2.includes("bool EmCima(Heroi h)")&&c2.includes("h.TakeDamage(dano,null,false)"));
test("Caveirona: tempo-limite, recarga e tag no item",()=>c2.includes("TempoLimite=2.5f,Recarga=3f,MultDano=3f,Tag=\"Hero\""));
test("Caveirona: material próprio por cópia",()=>c2.includes("mat=r.material"));
test("Porta do Ás: a carta veste a folha da porta normal do jogo",()=>c2.includes("CartaCobre.Vestir(go,porta,rend,tx)"));
test("item oculto fica no save e sai da loja",()=>{const g=Mod.gerar(map,{...spec,itens:[{...spec.itens[0],oculto:true}]});return g.arquivos["Plugin.cs"].includes("Oculto=true")&&g.arquivos["Plugin.cs"].includes("g.placeable=false; return;");});
test("bat copia as duas imagens da boca",()=>g2.arquivos["COMPILAR_E_INSTALAR.bat"].includes('copy /y "a.png"')&&g2.arquivos["COMPILAR_E_INSTALAR.bat"].includes('copy /y "f.png"'));
test("aula explica a mordida e a carta",()=>g2.aula.passos[7].includes("Mandibula")&&g2.aula.passos[7].includes("CartaCobre"));
test("alvo sem TakeDamage rejeitado",()=>reject(()=>Mod.gerar(map,{...sp2,itens:[{...sp2.itens[0],comportamento:{...comp,alvo:{classe:"Bicho",tag:"Hero"}}}]})));
test("comportamento desconhecido rejeitado",()=>reject(()=>Mod.gerar(map,{...sp2,itens:[{...sp2.itens[0],comportamento:{...comp,tipo:"voar"}}]})));
test("caveira-boca sem imagem da boca aberta rejeitada",()=>reject(()=>Mod.gerar(map,{...sp2,itens:[{...sp2.itens[0],mundoAberta:""}]})));
test("carta-porta em base sem campo open rejeitada",()=>reject(()=>Mod.gerar(map,{...sp2,itens:[{...sp2.itens[1],base:{tipo:"Armadilha"}}]})));
// modelos 3D: cenário como item (modelo3d) e monstros
const sp3={...spec,itens:[...spec.itens,{id:910009,nome:"Café",descricao:"cenário",preco:0,icone:"cafe.png",visual:"modelo3d",modelo:"cafe",categoria:"Armadilha",base:{tipo:"Armadilha"}}]};
const g3=Mod.gerar(map,sp3,{});
test("modelo3d gera Modelos.cs e referência ao Newtonsoft",()=>!!g3.arquivos["Modelos.cs"]&&g3.arquivos["RipMod.teste-mod.csproj"].includes("Newtonsoft.Json")&&g3.arquivos["Plugin.cs"].includes('Visual=="modelo3d"')&&g3.arquivos["Plugin.cs"].includes("BaseMaior=true"));
test("Modelos.cs tem gigante (2× vida) e bônus de XP por atacante",()=>/maxValue\*=2f/.test(g3.arquivos["Modelos.cs"])&&g3.arquivos["Modelos.cs"].includes("damageByInstigator")&&g3.arquivos["Modelos.cs"].includes("get_moneyUpkeep"));
test("modelo3d sem nome de modelo rejeitado",()=>reject(()=>Mod.gerar(map,{...sp3,itens:[{...sp3.itens[1],modelo:""}]})));
test("sem modelos 3D não gera Modelos.cs",()=>!g.arquivos["Modelos.cs"]&&!g.arquivos["RipMod.teste-mod.csproj"].includes("Newtonsoft"));
test("monstro em jogo sem registro de monstros rejeitado",()=>reject(()=>Mod.gerar(map,{...spec,monstros:[{id:920001,nome:"Kraken",modelo:"kraken",icone:"k.png",gigante:true}]})));
test("monstro com id repetido de item rejeitado",()=>reject(()=>Mod.gerar(map,{...spec,monstros:[{id:910001,nome:"Kraken",modelo:"kraken",icone:"k.png"}]})));
const fails=rows.filter(r=>!r.ok);
for(const r of rows)console.log((r.ok?"PASS ":"FAIL ")+r.name+(r.ok?"":" :: "+r.error));
console.log(rows.length-fails.length+" testes aprovados");
if(fails.length)process.exit(1);
