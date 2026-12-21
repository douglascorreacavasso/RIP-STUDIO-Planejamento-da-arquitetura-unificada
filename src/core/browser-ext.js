"use strict";
/* RIP · modo navegador/plugin (pedido do Doug, 20/12/2026).
   Fluxo: atalho .lnk (ou .exe) do navegador → identifica o navegador → acha os perfis →
   pergunta "usar o navegador ou um plugin?" → lista as extensões do perfil → dossiê da escolhida,
   com aula, receita de reprodução e nós para o grafo de aprendizado.
   Módulo puro: não lê disco. Quem lê é o IPC (src/browser-ipc.cjs) ou o runner (ext-run.js). */
function createBrowserExt(){
 const BROWSERS=[
  {id:"opera-gx",name:"Opera GX",exe:/opera gx/i,roaming:["Opera Software/Opera GX Stable"],chromium:true},
  {id:"opera",name:"Opera",exe:/[\\/]opera[\\/]|opera\.exe$/i,roaming:["Opera Software/Opera Stable"],chromium:true},
  {id:"chrome",name:"Google Chrome",exe:/chrome\.exe$/i,local:["Google/Chrome/User Data"],chromium:true},
  {id:"edge",name:"Microsoft Edge",exe:/msedge\.exe$/i,local:["Microsoft/Edge/User Data"],chromium:true},
  {id:"brave",name:"Brave",exe:/brave\.exe$/i,local:["BraveSoftware/Brave-Browser/User Data"],chromium:true},
  {id:"vivaldi",name:"Vivaldi",exe:/vivaldi\.exe$/i,local:["Vivaldi/User Data"],chromium:true},
  {id:"firefox",name:"Firefox",exe:/firefox\.exe$/i,roaming:["Mozilla/Firefox/Profiles"],chromium:false}
 ];
 const LOCATION={1:"loja (instalada pelo usuário)",2:"externa (registro)",3:"externa (pasta)",4:"sem pacote (pasta local)",5:"componente do navegador",8:"linha de comando",10:"componente externo"};

 /* ---- .lnk do Windows: só o necessário (LinkInfo → caminho local do alvo) ---- */
 function parseLnk(buf){
  if(!buf||buf.length<0x4C)throw Error("Atalho .lnk inválido");
  const u32=o=>buf[o]|(buf[o+1]<<8)|(buf[o+2]<<16)|(buf[o+3]*16777216);
  const u16=o=>buf[o]|(buf[o+1]<<8);
  if(u32(0)!==0x4C)throw Error("Atalho .lnk inválido (cabeçalho)");
  const flags=u32(0x14);let off=0x4C;
  if(flags&1){off+=2+u16(off);}
  if(!(flags&2))throw Error("Atalho sem LinkInfo (alvo não é arquivo local)");
  const li=off,hsz=u32(li+4),lflags=u32(li+8);
  if(!(lflags&1))throw Error("Atalho sem caminho local");
  const readA=o=>{let s="";while(o<buf.length&&buf[o])s+=String.fromCharCode(buf[o++]);return s;};
  const readW=o=>{let s="";while(o+1<buf.length&&(buf[o]|buf[o+1])){s+=String.fromCharCode(u16(o));o+=2;}return s;};
  let target="";
  if(hsz>=0x24){const uo=u32(li+0x1C);if(uo)target=readW(li+uo);}
  if(!target)target=readA(li+u32(li+0x10));
  if(!target)throw Error("Caminho do alvo vazio no atalho");
  return {target};
 }

 function browserFromExe(exe){
  const p=String(exe||"");
  for(const b of BROWSERS)if(b.exe.test(p))return {id:b.id,name:b.name,chromium:b.chromium};
  return null;
 }
 function profileRoots(id,env){
  const b=BROWSERS.find(x=>x.id===id);if(!b)return [];
  const out=[];
  for(const r of b.roaming||[])if(env.appdata)out.push(env.appdata+"/"+r);
  for(const r of b.local||[])if(env.localappdata)out.push(env.localappdata+"/"+r);
  return out;
 }
 function profilesFromLocalState(ls){
  const ic=ls&&ls.profile&&ls.profile.info_cache;
  if(!ic||typeof ic!=="object")return [{dir:"Default",name:"Default"}];
  return Object.keys(ic).map(k=>({dir:k,name:String(ic[k].name||k)}));
 }

 function msg(text,messages){
  const m=/^__MSG_(.+)__$/.exec(String(text||""));
  if(!m||!messages)return text;
  const key=Object.keys(messages).find(k=>k.toLowerCase()===m[1].toLowerCase());
  return key&&messages[key]&&messages[key].message?messages[key].message:text;
 }

 /* Preferences/Secure Preferences: o Chromium guarda cada extensão com manifest+path+location. */
 function listExtensions(prefsList,opts={}){
  const seen=new Map();
  const visit=(o,key,depth)=>{
   if(!o||typeof o!=="object"||depth>8)return;
   const m=o.manifest;
   const unpacked=(o.location===4||o.location===8)&&typeof o.path==="string"&&/^[A-Za-z]:[\\/]|^\//.test(o.path);
   if(/^[a-p]{32}$/.test(key)&&((m&&typeof m==="object"&&m.name&&("path" in o||"location" in o))||unpacked)){
    const mm=m&&typeof m==="object"?m:{};
    const prev=seen.get(key)||{};
    seen.set(key,{...prev,id:key,name:String(mm.name||prev.name||""),shortName:mm.short_name?String(mm.short_name):"",version:String(mm.version||prev.version||""),
     needsDiskManifest:!mm.name,
     manifestVersion:mm.manifest_version||null,location:o.location??prev.location??null,
     locationLabel:LOCATION[o.location]||"desconhecida",path:String(o.path||prev.path||""),
     enabled:!(Array.isArray(o.disable_reasons)&&o.disable_reasons.length)&&o.state!==0,
     component:o.location===5||o.location===10});
    return;
   }
   for(const k of Object.keys(o))visit(o[k],k,depth+1);
  };
  for(const p of prefsList||[])visit(p,"",0);
  let list=[...seen.values()];
  if(!opts.includeComponents)list=list.filter(e=>!e.component);
  return list.sort((a,b)=>a.name.localeCompare(b.name));
 }
 function extensionDir(ext,profileDir){
  if(!ext||!ext.path)return null;
  if(/^[A-Za-z]:[\\/]|^\//.test(ext.path))return ext.path;
  return profileDir+"/Extensions/"+ext.path.replace(/\\/g,"/");
 }

 /* ---- dossiê de extensão ---- */
 const API_SIGNALS={
  "rede · onHeadersReceived (fareja Content-Type)":"onHeadersReceived",
  "rede · onBeforeRequest":"onBeforeRequest",
  "rede · onBeforeSendHeaders (altera cabeçalhos)":"onBeforeSendHeaders",
  "rede · onCompleted":"onCompleted",
  "regras declarativas (declarativeNetRequest)":"declarativeNetRequest",
  "downloads do navegador":"downloads",
  "documento offscreen (blobs/áudio)":"offscreen",
  "injeção de script (scripting)":"executeScript",
  "armazenamento local":"storage.local",
  "abas":"tabs.query",
  "menu de contexto":"contextMenus",
  "notificações":"notifications",
  "mensagens internas":"runtime.sendMessage",
  "porta persistente":"runtime.connect",
  "MediaSource (MSE)":"MediaSource",
  "Blob URL":"createObjectURL"
 };
 const LIBS={
  "Video.js (player)":["videojs","vjs-"],"VHS http-streaming (Video.js)":["http-streaming","VhsHandler"],
  "m3u8-parser":["m3u8-parser"],"mpd-parser":["mpd-parser"],"mux.js (TS→MP4)":["mux.js","Transmuxer"],
  "hls.js":["Hls.DefaultConfig","hls.js"],"dash.js":["dashjs"],"Shaka Player":["shaka."],"ffmpeg.wasm":["ffmpeg"],
  "React":["react.production","__SECRET_INTERNALS"],"Chromecast SDK":["chrome.cast","cast.framework"],"mime-db":["application/vnd.3gpp"]
 };
 const MEDIA={
  "HLS (.m3u8)":["#EXTM3U","mpegurl"],"HLS com variantes de qualidade":["#EXT-X-STREAM-INF"],"HLS por faixa de bytes":["#EXT-X-BYTERANGE"],
  "HLS cifrado AES-128":["#EXT-X-KEY","AES-128"],"DASH (.mpd)":["application/dash+xml","SegmentTemplate"],
  "MP4 progressivo":["video/mp4"],"WebM":["video/webm"],"Áudio MP4/AAC":["audio/mp4"],"DRM (Widevine/EME)":["Widevine","requestMediaKeySystemAccess"]
 };
 const SITES=["youtube","vimeo","tiktok","instagram","facebook","twitter","twitch","dailymotion","soundcloud","vk.com","loom","wistia","ted.com","coub","youku"];
/* Sinais que limitam o que o farejador enxerga (usados pelo comparador de motores). */
 const FILTROS={
  "só o quadro principal (frameId 0)":["frameId!==0","frameId===0","frameId!=0","frameId==0"],
  "só a origem da página":[".origin!==s.origin","initiator!==s.origin","origin!==page"],
  "pede permissão na hora (opcional)":["permissions.request","permissions.contains"],
  "sessão de rede ligada pelo usuário":["networkSession","NET_TTL"],
  "busca a playlist e mede qualidades":["BANDWIDTH"],
  "lê duração dos segmentos":["#EXTINF","EXTINF"],
  "recusa playlist com chave":["chave declarada","#EXT-X-KEY\")"]
 };
 function count(t,needle){let n=0,i=0;while((i=t.indexOf(needle,i))!==-1){n++;i+=needle.length;}return n;}

 function extensionDossier(input){
  if(!input||typeof input!=="object")throw Error("Entrada do dossiê ausente");
  const man=input.manifest;
  if(!man||typeof man!=="object"||!man.manifest_version)throw Error("manifest.json inválido");
  const files=Array.isArray(input.files)?input.files.filter(f=>f&&typeof f.path==="string"):[];
  const read=typeof input.read==="function"?input.read:()=>"";
  const messages=input.messages||null;
  const name=msg(man.name,messages),short=man.short_name||"";
  const perms=[...(man.permissions||[])].map(String),hosts=[...(man.host_permissions||[]),...(man.manifest_version===2?(man.permissions||[]).filter(p=>/[:/*]/.test(p)):[])].map(String);
  const RISK={webRequest:"vê todas as requisições de rede",webRequestBlocking:"pode alterar requisições",downloads:"baixa arquivos",scripting:"injeta código nas páginas",tabs:"lê URL e título das abas",cookies:"lê cookies",history:"lê histórico",declarativeNetRequest:"altera cabeçalhos/bloqueia por regra",nativeMessaging:"fala com programa do Windows",debugger:"controle total de abas",management:"gerencia outras extensões"};
  const permissions=perms.map(p=>({perm:p,nota:RISK[p]||""}));
  const opcionais={permissoes:[...(man.optional_permissions||[])].map(String),hosts:[...(man.optional_host_permissions||[])].map(String)};
  const allSites=hosts.some(h=>h==="<all_urls>"||h==="*://*/*");
  const entry={
   serviceWorker:man.background&&(man.background.service_worker||null),
   backgroundScripts:(man.background&&man.background.scripts)||[],
   contentScripts:(man.content_scripts||[]).map(c=>({js:c.js||[],matches:c.matches||[],allFrames:!!c.all_frames,runAt:c.run_at||"document_idle"})),
   popup:(man.action&&man.action.default_popup)||(man.browser_action&&man.browser_action.default_popup)||null,
   sidebar:(man.sidebar_action&&man.sidebar_action.default_panel)||(man.side_panel&&man.side_panel.default_path)||null,
   optionsPage:man.options_page||(man.options_ui&&man.options_ui.page)||null
  };
  const code=files.filter(f=>/\.(js|mjs|html)$/i.test(f.path)&&!/^_metadata\//.test(f.path)).sort((a,b)=>b.size-a.size);
  const modules=[];const apiAgg={},libAgg={},mediaAgg={},siteAgg={},filtroAgg={};const rotulos=new Set();const domains=new Set();let analytics=0,remoteConfig=[];
  let totalRead=0;
  for(const f of code.slice(0,40)){
   let t="";try{t=String(read(f.path)||"");}catch(e){t="";}
   totalRead+=t.length;
   const sig={arquivo:f.path,bytes:f.size,apis:[],libs:[],midia:[]};
   for(const [k,n] of Object.entries(API_SIGNALS)){const c=count(t,n);if(c){sig.apis.push(k);apiAgg[k]=(apiAgg[k]||0)+c;}}
   for(const [k,ns] of Object.entries(LIBS)){if(ns.some(n=>t.includes(n))){sig.libs.push(k);libAgg[k]=(libAgg[k]||[]).concat(f.path);}}
   for(const [k,ns] of Object.entries(MEDIA)){if(ns.some(n=>t.includes(n))){sig.midia.push(k);mediaAgg[k]=(mediaAgg[k]||0)+1;}}
   for(const s of SITES){const c=count(t.toLowerCase(),s);if(c)siteAgg[s]=(siteAgg[s]||0)+c;}
   for(const m of t.matchAll(/https?:\/\/([a-z0-9.-]+\.[a-z]{2,})/gi))if(domains.size<200)domains.add(m[1].toLowerCase());
   analytics+=count(t,"google-analytics")+count(t,"collect?v=")+count(t,"gtag(");
   for(const [k,ns] of Object.entries(FILTROS)){const c=ns.reduce((n,x)=>n+count(t,x),0);if(c)filtroAgg[k]=(filtroAgg[k]||0)+c;}
   for(const m of t.matchAll(/https?:\/\/[^"'`\s]*config[^"'`\s]*\.json/gi))if(remoteConfig.length<5)remoteConfig.push(m[0].slice(0,140));
   const role=entry.serviceWorker===f.path?"service worker (motor em segundo plano)":entry.contentScripts.some(c=>c.js.includes(f.path))?"script de conteúdo (roda dentro das páginas)":/popup/i.test(f.path)?"janela do botão (popup)":/offscreen/i.test(f.path)?"documento offscreen":/player/i.test(f.path)?"player de prévia":/vendor|react|lib/i.test(f.path)?"biblioteca empacotada":"módulo";
   for(const m of t.matchAll(/["'>]([A-Za-zÀ-ú][A-Za-zÀ-ú ]{2,28})["'<]/g))if(rotulos.size<1500)rotulos.add(m[1].trim().toLowerCase());
   sig.papel=role;modules.push(sig);
  }
  const tem=k=>!!(apiAgg[k]||mediaAgg[k]||libAgg[k]);
  const engine=[];
  if(tem("rede · onHeadersReceived (fareja Content-Type)"))engine.push("Farejador de rede: todo cabeçalho de resposta passa por onHeadersReceived; o Content-Type/extensão decide se é mídia (MP4, WebM, HLS, DASH).");
  if(tem("rede · onBeforeSendHeaders (altera cabeçalhos)"))engine.push("Reenvio com cabeçalhos da página (Referer/Origin) para o servidor de mídia aceitar o download.");
  if(mediaAgg["HLS com variantes de qualidade"])engine.push("Lê a playlist mestre HLS e lista as qualidades (#EXT-X-STREAM-INF).");
  if(mediaAgg["HLS cifrado AES-128"])engine.push("Baixa a chave #EXT-X-KEY e decifra segmentos AES-128 (clear key, sem DRM).");
  if(mediaAgg["DASH (.mpd)"])engine.push("Interpreta manifestos DASH (SegmentTemplate) e monta a lista de segmentos.");
  if(libAgg["mux.js (TS→MP4)"])engine.push("Junta os segmentos .ts e converte para MP4 dentro do navegador (mux.js).");
  if(tem("documento offscreen (blobs/áudio)"))engine.push("Monta o arquivo final num documento offscreen (Blob) porque o service worker MV3 não cria Blob URL.");
  if(Object.keys(siteAgg).length)engine.push("Extratores específicos por site: "+Object.keys(siteAgg).slice(0,12).join(", ")+".");
  if(mediaAgg["DRM (Widevine/EME)"])engine.push("Reconhece mídia com DRM para avisar que não baixa (não quebra DRM).");
  const telemetry=[];
  if(analytics)telemetry.push("Google Analytics ("+analytics+" ocorrências)");
  for(const r of remoteConfig)telemetry.push("config remota: "+r);
  const store=man.update_url&&!/clients2\.google|edge\.microsoft|opera\.com/.test(man.update_url)?"loja de terceiros":man.update_url?"loja oficial":"sem loja (pacote local)";
  const licenca=man.update_url?"Extensão de loja, código minificado e sem licença aberta declarada: só estudo. Reproduzir o COMPORTAMENTO com código próprio; não copiar o código.":"Pacote local: verificar a licença do autor.";
  const aula={
   titulo:"Como funciona: "+name,
   passos:[
    "1 · Identidade: "+name+(short?" ("+short+")":"")+" v"+(man.version||"?")+", Manifest V"+man.manifest_version+", origem "+store+".",
    "2 · Permissões: "+(perms.join(", ")||"nenhuma")+(allSites?" + acesso a todos os sites":"")+". "+permissions.filter(p=>p.nota).map(p=>p.perm+" = "+p.nota).join("; ")+".",
    "3 · Onde roda: "+[entry.serviceWorker&&"service worker "+entry.serviceWorker,entry.contentScripts.length&&entry.contentScripts.length+" script(s) de conteúdo",entry.popup&&"popup "+entry.popup,entry.sidebar&&"painel lateral "+entry.sidebar].filter(Boolean).join(" · ")+".",
    "4 · Motor: "+(engine.join(" ")||"sem motor de rede identificado."),
    "5 · Bibliotecas empacotadas: "+(Object.keys(libAgg).join(", ")||"nenhuma reconhecida")+".",
    "6 · O que sai do computador: "+(telemetry.join("; ")||"nada identificado")+".",
    "7 · Para reproduzir com código próprio: farejador webRequest → classificador de mídia → parser HLS/DASH → baixador de segmentos com cabeçalhos da página → junção (TS/MP4) em offscreen → chrome.downloads.",
    "8 · Limite ético e legal: sem quebra de DRM, respeitar termos dos sites; licença: "+licenca
   ]
  };
  const receita=[
   {peca:"Farejador de rede",como:"chrome.webRequest.onHeadersReceived com <all_urls>, classificar por Content-Type e extensão, guardar por aba",presente:tem("rede · onHeadersReceived (fareja Content-Type)")},
   {peca:"Contador no ícone",como:"chrome.action.setBadgeText por aba com o número de mídias achadas",presente:true},
   {peca:"Parser HLS",como:"ler #EXTM3U, variantes (#EXT-X-STREAM-INF: BANDWIDTH/RESOLUTION), segmentos (#EXTINF), chaves (#EXT-X-KEY)",presente:!!mediaAgg["HLS (.m3u8)"]},
   {peca:"Parser DASH",como:"ler MPD: Representation, SegmentTemplate (media/initialization/$Number$/$Time$)",presente:!!mediaAgg["DASH (.mpd)"]},
   {peca:"Decifrar AES-128",como:"crypto.subtle.decrypt AES-CBC com IV do #EXT-X-KEY ou do número do segmento",presente:!!mediaAgg["HLS cifrado AES-128"]},
   {peca:"Junção dos segmentos",como:"concatenar .ts (válido) ou remuxar para MP4; montar Blob em documento offscreen",presente:!!libAgg["mux.js (TS→MP4)"]},
   {peca:"Cabeçalhos da página",como:"declarativeNetRequest (MV3) para Referer/Origin nas requisições da extensão",presente:tem("rede · onBeforeSendHeaders (altera cabeçalhos)")}
  ];
  return {schema:"rip-extension-dossier/1",nome:name,curto:short,versao:String(man.version||""),manifestVersion:man.manifest_version,origem:store,licenca,
   permissoes:permissions,todosOsSites:allSites,hosts,entradas:entry,
   arquivos:{total:files.length,bytes:files.reduce((s,f)=>s+(f.size||0),0),codigoLido:totalRead},
   modulos:modules,apis:apiAgg,bibliotecas:Object.keys(libAgg),midia:Object.keys(mediaAgg),sites:siteAgg,dominios:[...domains].sort(),
   telemetria:telemetry,motor:engine,aula,receita,opcionais,filtros:filtroAgg,
   acoesUI:messages?Object.entries(messages).filter(([k])=>/^action_|^player_title$|^qr_code_title$|^choice_video$/.test(k)).map(([k,v])=>({chave:k,rotulo:String(v&&v.message||"").split("|")[0]})):[],
   rotulos:[...rotulos].slice(0,1500)};
 }


 /* ---- comparador de motores: o que a extensão A consegue e a B não ---- */
 function compararMotores(a,b){
  if(!a||a.schema!=="rip-extension-dossier/1"||!b||b.schema!=="rip-extension-dossier/1")throw Error("Dois dossiês de extensão são necessários");
  const lac=[],ok=[];
  const has=(d,p)=>(d.permissoes||[]).some(x=>x.perm===p);
  const opt=(d,p)=>((d.opcionais||{}).permissoes||[]).includes(p);
  const f=(d,k)=>(d.filtros||{})[k]||0;
  const ap=(d,k)=>(d.apis||{})[k]||0;
  const md=(d,k)=>(d.midia||[]).includes(k);
  const add=(cond,item)=>{if(cond)lac.push(item);else ok.push(item.aspecto);};
  add(a.todosOsSites&&!b.todosOsSites,{aspecto:"Acesso a todos os sites",original:"host_permissions <all_urls> desde a instalação",meu:b.todosOsSites?"todos":"só os sites liberados"+(((b.opcionais||{}).hosts||[]).length?" (opcional, pedido na hora)":""),
   efeito:"No Manifest V3 o webRequest só mostra requisições para hosts com permissão. O vídeo quase sempre vem de outro domínio (CDN do player, ex.: *.pandavideo.com.br), então o meu não enxerga a playlist .m3u8.",
   correcao:"Oferecer um modo que peça <all_urls> (opcional, com consentimento) e observe a CDN do player, não só o domínio da página.",peso:3});
  add(has(a,"webRequest")&&!has(b,"webRequest"),{aspecto:"Farejador de rede sempre ligado",original:"webRequest obrigatório, ouvinte registrado no início do service worker",meu:opt(b,"webRequest")?"webRequest opcional; só liga quando o usuário ativa a análise":"sem webRequest",
   efeito:"A playlist mestre é pedida quando a página carrega. Se o farejador só liga depois (ao abrir o popup), essa requisição já passou e nunca é vista.",
   correcao:"Gravar por aba desde o carregamento (modo caçador persistente em storage.session) e limpar ao trocar de página.",peso:3});
  add(!f(a,"sessão de rede ligada pelo usuário")&&f(b,"sessão de rede ligada pelo usuário"),{aspecto:"Sessão com prazo",original:"sem prazo",meu:"sessão de 10 min ligada à mão",efeito:"Depois do prazo ou ao recarregar, a lista some.",correcao:"Manter a gravação enquanto a aba existir no modo caçador.",peso:2});
  add(!f(a,"só o quadro principal (frameId 0)")&&f(b,"só o quadro principal (frameId 0)"),{aspecto:"Players dentro de iframe",original:"aceita qualquer frameId",meu:"filtra frameId 0 / origem da página em parte do código",efeito:"Players embutidos (iframe de outra origem) ficam de fora da contagem.",correcao:"Aceitar todos os quadros da aba para manifestos; usar a origem só como rótulo.",peso:2});
  const csA=((a.entradas||{}).contentScripts||[]).some(c=>c.allFrames),csB=((b.entradas||{}).contentScripts||[]).some(c=>c.allFrames);
  add(csA&&!csB,{aspecto:"Script em todos os quadros",original:"content_scripts all_frames: true",meu:"só o documento principal",efeito:"Vídeos em iframes não aparecem na varredura da página.",correcao:"all_frames: true (ou injeção sob demanda em todos os quadros).",peso:1});
  add(f(a,"busca a playlist e mede qualidades")&&f(a,"lê duração dos segmentos")&&!(f(b,"busca a playlist e mede qualidades")&&ap(b,"rede · onHeadersReceived (fareja Content-Type)")&&f(b,"lê duração dos segmentos")>1),{aspecto:"Qualidades com tamanho",original:"busca a playlist mestre e mostra cada qualidade (1080p, 720p…) com MB",meu:"mostra só que há transmissão",efeito:"O usuário não escolhe a qualidade nem sabe o tamanho.",correcao:"Buscar a mestre, cada variante, somar #EXTINF × BANDWIDTH/8.",peso:2});
  add(ap(a,"documento offscreen (blobs/áudio)")&&!ap(b,"documento offscreen (blobs/áudio)")&&!ap(b,"Blob URL"),{aspecto:"Montar o arquivo no navegador",original:"offscreen + Blob",meu:"depende de programa externo",efeito:"Sem baixar direto pelo navegador.",correcao:"Página da extensão que baixa os segmentos e junta em .ts (Blob + downloads).",peso:2});
  add(md(a,"HLS cifrado AES-128")&&!md(b,"HLS cifrado AES-128"),{aspecto:"HLS com chave AES-128",original:"decifra",meu:"recusa",efeito:"Vídeos com #EXT-X-KEY não são baixados.",correcao:"Decisão do dono do projeto: a regra atual é não usar chaves. Só mostrar o aviso.",peso:0,regra:true});
  add(md(a,"DASH (.mpd)")&&!md(b,"DASH (.mpd)"),{aspecto:"DASH",original:"lê MPD",meu:"não lê",efeito:"Sites com DASH ficam de fora.",correcao:"Parser MPD (SegmentTemplate).",peso:1});
  const meus=new Set((b.rotulos||[]).map(x=>x.toLowerCase()));
  const faltaAcao=(a.acoesUI||[]).filter(x=>x.rotulo&&/^action_/.test(x.chave)&&!meus.has(x.rotulo.toLowerCase()));
  if(faltaAcao.length)lac.push({aspecto:"Ações de cada item na lista",original:(a.acoesUI||[]).filter(x=>/^action_/.test(x.chave)).map(x=>x.rotulo).join(", "),meu:"faltam: "+faltaAcao.map(x=>x.rotulo).join(", "),efeito:"O usuário não consegue reproduzir, copiar o link, ver o QR, abrir ou mandar para a TV direto da lista.",correcao:"Uma barra de ações por item (e o equivalente nos outros tipos de arquivo).",peso:2});
  lac.sort((x,y)=>y.peso-x.peso);
  const aula=["Por que a "+(a.curto||a.nome)+" acha o vídeo e a "+(b.curto||b.nome)+" não:",...lac.filter(x=>!x.regra).map((x,i)=>(i+1)+" · "+x.aspecto+": "+x.efeito+" Correção: "+x.correcao)];
  return {schema:"rip-extension-compare/1",original:a.nome+" v"+a.versao,meu:b.nome+" v"+b.versao,lacunas:lac,iguais:ok,aula,
   resumo:lac.filter(x=>!x.regra).length?"Diferenças que explicam a falha: "+lac.filter(x=>x.peso>=3).map(x=>x.aspecto).join(" + "):"Os motores equivalem nos pontos medidos."};
 }

 function graphFrom(d,at){
  if(!d||d.schema!=="rip-extension-dossier/1")throw Error("Dossiê de extensão necessário");
  const t=Number.isSafeInteger(at)&&at>=0?at:Date.now();
  const slug=s=>String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/(^-+|-+$)/g,"").slice(0,40)||"ext";
  const P="projeto:ext-"+slug(d.curto||d.nome);
  const nodes=[{id:P,type:"projeto",label:("Extensão · "+(d.curto||d.nome)).slice(0,100),count:1,last:t}],edges=[];
  const A="aula:"+P.slice(8);
  nodes.push({id:A,type:"aula",label:d.aula.titulo.slice(0,100),count:1,last:t});edges.push({from:P,to:A,type:"dossie",count:1,last:t});
  for(const m of d.midia.slice(0,8)){const id="tema:"+P.slice(8)+"/midia/"+slug(m);nodes.push({id,type:"tema",label:m.slice(0,100),count:1,last:t});edges.push({from:P,to:id,type:"suporta",count:1,last:t});}
  for(const r of d.receita){const id="tema:"+P.slice(8)+"/peca/"+slug(r.peca);nodes.push({id,type:"tema",label:r.peca.slice(0,100),count:1,last:t});edges.push({from:A,to:id,type:"ensina",count:1,last:t});}
  return {schema:"rip-learning-graph/1",version:1,enabled:true,nodes,edges,events:[{id:"ev-ext-"+t.toString(36),kind:"evidence",at:t,nodes:[P,A],outcome:"dossiê de extensão gerado pelo RIP",source:"rip:extension-dossier"}]};
 }

 return {BROWSERS,parseLnk,browserFromExe,profileRoots,profilesFromLocalState,listExtensions,extensionDir,msg,extensionDossier,compararMotores,graphFrom};
}
if(typeof module!=="undefined"&&module.exports)module.exports=createBrowserExt;else globalThis.RIPBrowserExt=createBrowserExt;
