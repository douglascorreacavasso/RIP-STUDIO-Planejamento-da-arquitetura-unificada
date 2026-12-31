"""MegaVisi clean-source desktop: independent worktables and checkpoints."""
import tkinter as tk
from tkinter import ttk,filedialog,messagebox
from pathlib import Path
from queue import Queue,Empty
from threading import Thread,Event,BoundedSemaphore
import hashlib,os,json,time,math,stat
from progress_ui import checkpoint_snapshot, phase_view, progress_text, recover_selection
from window_shell import configure_native_shell, set_identity, install_chrome_icon
from PIL import Image,ImageTk,ImageOps
from engine import Index,safe,digest
from media_engines import compare_pair,video_signature,document_text
from feedback import Feedback,features
from trecho_visual import compare_indexed,previews as excerpt_previews

SCAN=BoundedSemaphore(2);HEAVY=BoundedSemaphore(1)
LABELS={'images':'Imagens','videos':'Vídeos','documents':'Documentos'}
BASE=Path(os.environ.get('LOCALAPPDATA',str(Path.home())))/'MegaVisi-FonteLimpa'
ROTULOS={'pastas':'Pastas','pendentes':'Pendentes','erros_pastas':'Pastas com erro','fotos':'Arquivos','erros_fotos':'Arquivos com erro','grupos_exatos':'Grupos idênticos','pares_visuais':'Pares candidatos','grupos_visuais_incompletos':'Grupos incompletos','conteudo_indexado':'Conteúdo indexado','comparados':'Comparados','filtrados_carregador':'Filtrados pelo carregador','dhash_distance':'Distância estrutural','normalized_pixel_mae':'Diferença média de pixels','decoded_rgba_identical':'Pixels RGBA idênticos','ota_appearance':'Aparência (OTA)','ocrota_sharpness':'Nitidez (OCROTA)','gemeo_visual':'Gêmeo Visual','color_mae':'Diferença de cor','band_relative_error':'Diferença de textura','orientation_l1':'Diferença de orientação','edge_relative_error':'Diferença de bordas','sample_distances':'Distâncias nas cinco amostras','duration_seconds':'Duração em segundos','normalized_text_identical':'Texto normalizado idêntico','simhash_distance':'Distância textual','words':'Palavras','scope':'Alcance','train':'Treino','validation':'Validação','conflicted':'Rótulos conflitantes','accepted':'Modelo aceito','baseline':'Referência anterior','candidate':'Candidato','accuracy':'Acurácia','log_loss':'Perda logarítmica','brier':'Erro de calibração','count':'Quantidade'}
ESTADOS={'prepared':'Preparado','linked':'Vinculado','moved':'Movido','restored':'Restaurado','selected':'Marcado','held':'Retido','miniatura_igual':'Miniatura igual','candidato_visual':'Candidato visual','conflito_metadados':'Conflito de metadados','diferente_nesta_comparacao':'Diferente nesta comparação'}
LIMITES={'visual evidence only; no physical identity or automatic removal':'Evidência visual apenas; não comprova identidade nem autoriza remoção.','five sample comparisons; not full video, no audio':'Cinco amostras do vídeo; não compara conteúdo completo nem áudio.','text only; not byte identity':'Compara texto, não identidade de bytes.'}
def pt_value(value):
    if isinstance(value,bool):return 'Sim' if value else 'Não'
    if value is None:return 'Não disponível'
    if isinstance(value,dict):return {ROTULOS.get(k,k.replace('_',' ')):pt_value(v) for k,v in value.items()}
    if isinstance(value,list):return [pt_value(v) for v in value]
    if isinstance(value,str):return ESTADOS.get(value,LIMITES.get(value,value))
    return value

def pt_error(exc):
    text=str(exc);m={'link/reparse point':'Atalho ou ponto de junção não permitido','file changed; rescan required':'Arquivo alterado; reindexe a pasta','outside selection':'Arquivo fora da pasta selecionada','unsafe file identity':'Identidade de arquivo insegura','not exact duplicates':'Os arquivos não são idênticos','checkpoint belongs to another root':'Checkpoint de outra pasta','checkpoint kind mismatch':'Checkpoint de outro tipo de arquivo','no extractable text; no OCR claim':'Texto não extraível; comparação de OCR não realizada','video not decoded':'Não foi possível decodificar o vídeo','incomplete video samples':'Amostras do vídeo incompletas','original occupied; no overwrite':'O caminho original está ocupado; nada foi sobrescrito','image exceeds pixel budget':'Imagem excede o limite de pixels','document exceeds file budget':'Documento excede o limite de tamanho','changed during content indexing':'Arquivo alterado durante análise','not restorable':'Recibo não restaurável','image too small for OTA/OCROTA':'Imagem muito pequena para OTA/OCROTA','image exceeds safe pixel limit':'Imagem excede o limite seguro de pixels','PDF page stream exceeds budget':'Página PDF excede o limite de processamento','document XML exceeds budget':'Documento XML excede o limite','XML DTD forbidden':'DTD XML não permitido','encrypted or large PDF; exact hash only':'PDF criptografado ou grande: apenas hash exato'}
    return m.get(text,'Falha na operação; nenhum resultado confirmado ('+type(exc).__name__+').')

def validate_folder(value):
    p=Path(os.path.expandvars(value.strip().strip('"'))).expanduser().absolute()
    if '..' in p.parts or not value.strip() or not p.is_dir():raise ValueError('Pasta inexistente ou caminho não é uma pasta.')
    for a in (p,*p.parents):safe(a)
    # Confirm readability without enumerating or opening user files.
    with os.scandir(p):pass
    return p

def wait_slot(sem,stop):
    while not stop.is_set():
        if sem.acquire(timeout=.2):return True
    return False

class Mesa(ttk.Frame):
    def __init__(self,parent,kind):
        super().__init__(parent,padding=4);self.kind=kind;self.root_path=None;self.selected_roots=[];self.opts=(True,0,0,False);self.db_path=None;self.worker=None;self.stop=Event();self.events=Queue();self.imgs=[];self.tiles_images=[];self.rows=[];self.page=0;self.similar=False;self.marked=False;self.token=0;self.pair_result=None;self.active_threshold=3;self.page_size=24;self.suggested={};self.tree_paths={};self._run_active=False;self.phase='idle';self.last_snapshot=None;self.partial_rows=None;self._controls={};self._pause_controls=[];self.consultive_order=tk.BooleanVar(value=False);self.consultive_original=None;self._consultive_reordering=False
        self.recent_file=BASE/(kind+'-recent.json');self.recent=[]
        try:self.recent=[x for x in json.loads(self.recent_file.read_text(encoding='utf8')) if isinstance(x,str)][:12]
        except (OSError,ValueError,TypeError):pass
        # VisiPics arrangement: full-height candidate thumbnails at left; folder browser,
        # queue, statistics, filter tabs and tools upper right; large preview lower right.
        split=ttk.Panedwindow(self,orient='horizontal');split.pack(fill='both',expand=True)
        results=ttk.Frame(split,padding=4);right=ttk.Frame(split,padding=4);split.add(results,weight=2);split.add(right,weight=5)
        ttk.Label(results,text='GRUPOS DE DUPLICATAS',font=('Segoe UI',12,'bold'),style='Acende.TLabel').pack(anchor='w')
        self.results_message=ttk.Label(results,text='Selecione pastas e pressione Iniciar. Os grupos aparecem após confirmação.',wraplength=300,justify='left',padding=(6,8));self.results_message.pack(fill='x')
        nav=ttk.Frame(results);nav.pack(fill='x',pady=4);ttk.Button(nav,text='Idênticas',command=lambda:self.refresh(False)).pack(side='left');ttk.Button(nav,text='Semelhantes',command=lambda:self.refresh(True)).pack(side='left');ttk.Button(nav,text='Marcadas',command=self.show_marks).pack(side='left')
        if kind=='images':ttk.Checkbutton(results,text='Ordem consultiva R3B (experimental)',variable=self.consultive_order,command=self.toggle_consultive).pack(anchor='w')
        tilebox=ttk.Frame(results);tilebox.pack(fill='both',expand=True);self.canvas=tk.Canvas(tilebox,bg='#0b1710',highlightthickness=1,highlightbackground='#426f32');scroll=ttk.Scrollbar(tilebox,orient='vertical',command=self.canvas.yview);self.canvas.configure(yscrollcommand=scroll.set);scroll.pack(side='right',fill='y');self.canvas.pack(side='left',fill='both',expand=True);self.tiles=ttk.Frame(self.canvas);self.tilewin=self.canvas.create_window((0,0),window=self.tiles,anchor='nw');self.tiles.bind('<Configure>',lambda e:self.canvas.configure(scrollregion=self.canvas.bbox('all')));self.canvas.bind('<Configure>',lambda e:self.canvas.itemconfigure(self.tilewin,width=e.width));self.canvas.bind('<MouseWheel>',lambda e:self.canvas.yview_scroll(-int(e.delta/120),'units'))
        # The hidden tree is the structured selection backing the thumbnail grid.
        self.tree=ttk.Treeview(results,columns=('a','b','e'),show='headings',selectmode='extended');self.tree.bind('<<TreeviewSelect>>',self.preview)
        page=ttk.Frame(results);page.pack(fill='x');ttk.Button(page,text='◀',command=lambda:self.paginate(-1)).pack(side='left');self.page_label=ttk.Label(page,text='Página 1');self.page_label.pack(side='left',expand=True);ttk.Button(page,text='▶',command=lambda:self.paginate(1)).pack(side='right');ttk.Label(results,text='Clique na cópia para marcar; clique na referência para ampliar.',wraplength=310).pack(fill='x')
        upper=ttk.Frame(right);upper.pack(fill='x');upper.grid_columnconfigure(0,weight=0,minsize=155);upper.grid_columnconfigure(1,weight=1,minsize=360);upper.grid_columnconfigure(2,weight=0,minsize=130);folder=ttk.LabelFrame(upper,text='Navegador de pastas',padding=4);folder.grid(row=0,column=0,sticky='ns');self.foldertree=ttk.Treeview(folder,show='tree',height=10);self.foldertree.column('#0',width=150,minwidth=130);self.foldertree.pack(fill='both',expand=True);self.foldertree.bind('<<TreeviewOpen>>',self.expand_folder);self.foldertree.bind('<<TreeviewSelect>>',self.folder_pick);self.foldertree.bind('<Double-1>',lambda e:self.choose());self.populate_folders()
        central=ttk.Frame(upper,padding=4);central.grid(row=0,column=1,sticky='nsew');paths=ttk.LabelFrame(central,text='Pastas selecionadas',padding=3);paths.pack(fill='x');pr=ttk.Frame(paths);pr.pack(fill='x');self.path=ttk.Combobox(pr,values=self.recent,width=19);self.path.pack(side='left',fill='x',expand=True);ttk.Button(pr,text='Procurar…',command=self.browse).pack(side='left');ttk.Button(pr,text='+',command=self.choose).pack(side='left');self.path.bind('<Return>',lambda e:self.choose());self.folderlist=tk.Listbox(paths,height=2,bg='#0c1810',fg='#e6f9e7',selectbackground='#b5fb36',selectforeground='#0a1605',exportselection=False);self.folderlist.pack(fill='both');fl=ttk.Frame(paths);fl.pack(fill='x');ttk.Button(fl,text='− Remover',command=self.remove_folder).pack(side='left');ttk.Button(fl,text='↑',command=lambda:self.reorder(-1)).pack(side='right');ttk.Button(fl,text='↓',command=lambda:self.reorder(1)).pack(side='right')
        panels=ttk.Frame(central);panels.pack(fill='both',expand=True,pady=3);meter=ttk.LabelFrame(panels,text='Processamento',padding=4);meter.pack(side='left',fill='y',expand=False);self.meter=ttk.Label(meter,text='Pastas restantes: 0\nArquivos carregados: 0\nGrupos idênticos: 0\nPares candidatos: 0\n00:00:00',justify='left');self.meter.pack(anchor='w');self.phase_label=ttk.Label(meter,text='Aguardando início',style='Acende.TLabel',wraplength=184);self.phase_label.pack(fill='x',pady=(5,0));self.progress=ttk.Progressbar(meter,mode='determinate',maximum=100);self.progress.pack(fill='x',pady=3);self.phase_count=ttk.Label(meter,text='Sem atividade',wraplength=185,justify='left');self.phase_count.pack(fill='x');self.content_progress=ttk.Progressbar(meter,mode='determinate',maximum=100);self.content_progress.pack(fill='x',pady=3);self.secondary_label=ttk.Label(meter,text='Comparação: não iniciada',wraplength=185);self.secondary_label.pack(fill='x');buttons=ttk.Frame(meter);buttons.pack(fill='x',pady=3);stop_btn=ttk.Button(buttons,text='■ Parar',command=self.request_stop,state='disabled');stop_btn.pack(side='left');start_btn=ttk.Button(buttons,text='▶',command=self.start);start_btn.pack(side='left');pause_btn=ttk.Button(buttons,text='Ⅱ',command=self.request_stop,state='disabled');pause_btn.pack(side='left');self._pause_controls=[stop_btn,pause_btn];self._start_btn=start_btn;ttk.Button(meter,text='Reindexar',command=lambda:self.start(True)).pack(fill='x')
        options=ttk.Notebook(panels,width=218);self.options=options;options.pack(side='left',fill='both',expand=True,padx=3);filt=ttk.Frame(options,padding=4);loader=ttk.Frame(options,padding=4);auto=ttk.Frame(options,padding=4);options.add(filt,text='Filtro');options.add(loader,text='Carregador');options.add(auto,text='Seleção automática')
        self.threshold=tk.IntVar(value=3);sl=ttk.Frame(filt);sl.pack(side='left');ttk.Label(sl,text='Rigoroso').pack();self.slider=tk.Scale(sl,from_=0,to=7,resolution=1,orient='vertical',variable=self.threshold,showvalue=True,length=88,bg='#101d17',fg='#b5fb36',troughcolor='#294830',highlightthickness=0);self.slider.pack();ttk.Label(sl,text='Flexível').pack();info=ttk.Frame(filt);info.pack(side='left',fill='both',expand=True,padx=4);ttk.Label(info,text='0 = muito rigoroso\n3 = básico\n7 = mais flexível\n\nRegula a distância de conteúdo. Mesmo rigoroso não prova identidade de arquivo.',wraplength=126).pack(anchor='w');self.visual=tk.BooleanVar(value=True);ttk.Checkbutton(info,text='Comparar conteúdo',variable=self.visual).pack(anchor='w');ttk.Button(info,text='Recomparar',command=self.start).pack(fill='x')
        self.recursive=tk.BooleanVar(value=True);ttk.Checkbutton(loader,text='Incluir subpastas',variable=self.recursive).pack(anchor='w');self.rotate=tk.BooleanVar(value=False);ttk.Checkbutton(loader,text='Rotações e espelhamentos',variable=self.rotate).pack(anchor='w');self.minpx=tk.StringVar(value='0');self.maxpx=tk.StringVar(value='0');ttk.Label(loader,text='Imagens – resolução mínima (px)').pack(anchor='w');ttk.Entry(loader,textvariable=self.minpx,width=8).pack(anchor='w');ttk.Label(loader,text='Resolução máxima (0 = livre)').pack(anchor='w');ttk.Entry(loader,textvariable=self.maxpx,width=8).pack(anchor='w');ttk.Label(loader,text='As outras mesas ignoram resolução.',wraplength=175).pack(anchor='w')
        ttk.Label(auto,text='Preservar a melhor referência:').pack(anchor='w');self.policy=ttk.Combobox(auto,state='readonly',values=('Arquivo mais antigo','Caminho mais curto','Ordem alfabética','Ordem das pastas'),width=17);self.policy.current(0);self.policy.pack(fill='x');self.low_resolution=tk.BooleanVar(value=True);self.small_size=tk.BooleanVar(value=False);self.low_sharpness=tk.BooleanVar(value=True);ttk.Checkbutton(auto,text='Menor resolução',variable=self.low_resolution).pack(anchor='w');ttk.Checkbutton(auto,text='Menor tamanho',variable=self.small_size).pack(anchor='w');ttk.Checkbutton(auto,text='Menor nitidez',variable=self.low_sharpness).pack(anchor='w');ttk.Label(auto,text='Semelhantes: sugestão, não exclusão.',wraplength=175).pack(anchor='w')
        tools=ttk.Frame(upper,padding=3);tools.grid(row=0,column=2,sticky='ns');ttk.Label(tools,text='Ferramentas',style='Acende.TLabel').pack(anchor='w');ttk.Button(tools,text='Reincluir pasta',command=self.choose).pack(fill='x');ttk.Button(tools,text='Desmarcar',command=self.unselect).pack(fill='x');ttk.Button(tools,text='Ignorar pasta',command=self.remove_folder).pack(fill='x');ttk.Button(tools,text='Seleção automática',command=self.auto_select).pack(fill='x');ttk.Button(tools,text='Sugerir qualidade',command=self.suggest_quality).pack(fill='x');ttk.Button(tools,text='Ordenar (neural)',command=self.rank_page).pack(fill='x');ttk.Button(tools,text='Comparar trecho',command=self.choose_excerpt).pack(fill='x');ttk.Button(tools,text='Limpar marcação',command=self.clear_marks).pack(fill='x');ttk.Label(tools,text='Ações',style='Acende.TLabel').pack(anchor='w',pady=3);ttk.Button(tools,text='Mover',command=self.move).pack(fill='x');ttk.Button(tools,text='Excluir (quarentena)',command=self.move_marked).pack(fill='x');ttk.Button(tools,text='Restaurar',command=self.receipts).pack(fill='x')
        previewbox=ttk.LabelFrame(right,text='Pré-visualização',padding=4);previewbox.pack(fill='both',expand=True,pady=4);pane=ttk.Frame(previewbox);pane.pack(fill='both',expand=True);self.left=ttk.Label(pane,text='Referência',anchor='center',wraplength=300);self.right=ttk.Label(pane,text='Candidata',anchor='center',wraplength=300);self.left.pack(side='left',expand=True,fill='both');self.right.pack(side='left',expand=True,fill='both');self.evidence=ttk.Label(previewbox,text='Selecione um par para comparar.',wraplength=720,padding=3);self.last_evidence=None;self.evidence.pack(fill='x');controls=ttk.Frame(previewbox);controls.pack(fill='x');self.yes=ttk.Button(controls,text='✓ Confirmar semelhança',command=lambda:self.teach(1),state='disabled');self.no=ttk.Button(controls,text='✗ Rejeitar semelhança',command=lambda:self.teach(0),state='disabled');self.yes.pack(side='left');self.no.pack(side='left');ttk.Button(controls,text='Detalhes',command=self.detail).pack(side='left');ttk.Label(controls,text='Rede aprende com revisão.').pack(side='left',padx=5);self.status=ttk.Label(right,text='Adicione pastas e pressione ▶ para iniciar.',wraplength=700,padding=4);self.status.pack(fill='x');self.recover_previous();self.after(160,self.poll)
    def recover_previous(self):
        v=recover_selection(BASE,self.kind,self.recent)
        if not v:return
        self.selected_roots=[Path(r) for r in v['roots']];self.path.set(str(self.selected_roots[0]));self.redraw_folders()
        self.recursive.set(v['opts'][0]);self.minpx.set(str(v['opts'][1]));self.maxpx.set(str(v['opts'][2]));self.rotate.set(v['opts'][3])
        self.phase_label.config(text='Checkpoint disponível');self.results_message.config(text='Última seleção recuperada, sem leitura nova. Pressione ▶ para retomar.')
        self.meter.config(text=f"Pastas restantes: {v['pending']:,}\nArquivos carregados: {v['files']:,}\nGrupos: aguardando confirmação\nCheckpoint local preservado")
        self.phase_count.config(text=f"{v['directories']-v['pending']:,}/{v['directories']:,} pastas conhecidas");self.status.config(text='Checkpoint anterior disponível; nenhuma nova varredura iniciada.')
    def populate_folders(self):
        roots=[Path.home(),Path.home()/'Desktop',Path.home()/'Documents',Path.home()/'Pictures',Path.home()/'Downloads']+[Path(f'{x}:\\') for x in 'CDEFG']
        for q in roots:
            try:
                if not q.is_dir():continue
                safe(q);labels={'Desktop':'Área de trabalho','Documents':'Documentos','Pictures':'Imagens','Downloads':'Downloads'};node=self.foldertree.insert('','end',text=str(q) if q.parent==q else labels.get(q.name,q.name));self.tree_paths[node]=q;self.foldertree.insert(node,'end',text='…')
            except (OSError,ValueError):pass
    def expand_folder(self,_=None):
        if self.busy():return
        node=self.foldertree.focus();q=self.tree_paths.get(node)
        if not q:return
        children=self.foldertree.get_children(node)
        if len(children)!=1 or self.foldertree.item(children[0],'text')!='…':return
        self.foldertree.delete(*children)
        try:
            with os.scandir(q) as entries:
                count=0
                for ent in entries:
                    if count>=250:break
                    try:
                        if not ent.is_dir(follow_symlinks=False):continue
                        safe(ent.path);child=self.foldertree.insert(node,'end',text=ent.name);self.tree_paths[child]=Path(ent.path);self.foldertree.insert(child,'end',text='…');count+=1
                    except (OSError,ValueError):continue
        except OSError:self.status.config(text='Pasta sem acesso.')
    def folder_pick(self,_=None):
        if self.busy():return
        q=self.tree_paths.get(self.foldertree.focus())
        if q:self.path.set(str(q))
    def invalidate_view(self):
        self.consultive_original=None;self.last_snapshot=None;self.partial_rows=None;self.phase='idle';self.results_message.config(text='Seleção alterada. Pressione Iniciar ou retomar.');self.phase_label.config(text='Aguardando início');self.evidence_clean();self.token+=1;self.db_path=None;self.root_path=None;self.rows=[];self.suggested={};self.pair_result=None;self.last_evidence=None;self.tree.delete(*self.tree.get_children());self.render_tiles();self.yes.config(state='disabled');self.no.config(state='disabled');self.evidence.config(text='Seleção de pastas mudou; pressione iniciar ou retomar.')
    def redraw_folders(self):
        self.folderlist.delete(0,'end')
        for q in self.selected_roots:self.folderlist.insert('end',str(q))
    def remove_folder(self):
        if self.busy():return
        ids=self.folderlist.curselection()
        for i in reversed(ids):self.selected_roots.pop(i)
        if ids:self.invalidate_view()
        self.redraw_folders();self.status.config(text='Pasta retirada da seleção; nenhum arquivo foi movido.')
    def reorder(self,d):
        ids=self.folderlist.curselection()
        if not ids or self.busy():return
        i=ids[0];j=i+d
        if 0<=j<len(self.selected_roots):self.selected_roots[i],self.selected_roots[j]=self.selected_roots[j],self.selected_roots[i];self.redraw_folders();self.folderlist.selection_set(j)
    def index(self):return Index(self.db_path,self.root_path,self.kind,*self.opts)
    def render_tiles(self,marked_override=None):
        for w in self.tiles.winfo_children():w.destroy()
        self.tiles_images=[]
        marked=set() if marked_override is None else set(marked_override)
        if marked_override is None and self.db_path and not self.busy():
            idx=self.index()
            try:
                paths=[r[1] for r in self.rows]
                if paths:marked={x[0] for x in idx.db.execute("SELECT copy FROM selection WHERE state='selected' AND copy IN ("+','.join('?' for _ in paths)+")",paths)}
            finally:idx.close()
        for i,(a,b,e,sim) in enumerate(self.rows):
            group=ttk.Frame(self.tiles,padding=3);group.pack(fill='x',pady=2);ttk.Label(group,text=f'Grupo/Par {self.page*self.page_size+i+1} · '+(f'Distância {e}' if sim else 'SHA-256 idêntico'),style='Acende.TLabel').pack(anchor='w');pair=ttk.Frame(group);pair.pack(fill='x')
            for pth,iscopy in ((a,False),(b,True)):
                text=('✓ Marcada' if iscopy and (b in marked or i in self.suggested) else ('Candidata' if iscopy else 'Referência'))+'\n'+Path(pth).name[:24];pic=None
                if self.kind=='images':
                    try:
                        pp=Path(pth).absolute()
                        roots=[Path(r).absolute() for r in (self.root_path or [])] if isinstance(self.root_path,(list,tuple)) else [Path(self.root_path).absolute()] if self.root_path else []
                        if '..' in pp.parts or not any(pp!=r and pp.is_relative_to(r) and (self.opts[0] or pp.parent==r) for r in roots):raise ValueError('outside selection')
                        for ancestor in (pp,*pp.parents):safe(ancestor)
                        before=safe(pp)
                        if not stat.S_ISREG(before.st_mode):raise ValueError('not image file')
                        with Image.open(pp) as raw:
                            if raw.width*raw.height<=4_000_000:
                                im=ImageOps.exif_transpose(raw).copy();im.thumbnail((92,66))
                                after=safe(pp)
                                if (before.st_size,before.st_mtime_ns,before.st_ino)!=(after.st_size,after.st_mtime_ns,after.st_ino):raise ValueError('changed thumbnail')
                                pic=ImageTk.PhotoImage(im);self.tiles_images.append(pic)
                    except (OSError,ValueError):pass
                if self.busy():btn=ttk.Label(pair,text=text,image=pic or '',compound='top',anchor='center',width=14,style='Partial.TLabel')
                else:btn=ttk.Button(pair,text=text,image=pic or '',compound='top',width=14,command=lambda i=i,c=iscopy:self.pick_tile(i,c))
                btn.pack(side='left',expand=True,fill='x',padx=1)
        self.canvas.yview_moveto(0)
    def pick_tile(self,i,copy):
        if self.busy() or i>=len(self.rows):return
        a,b,e,sim=self.rows[i]
        if copy and not sim and self.db_path and not self.busy():
            idx=self.index()
            try:
                old=idx.db.execute("SELECT 1 FROM selection WHERE copy=? AND state='selected'",(b,)).fetchone()
                if old:idx.unselect([b])
                else:
                    conflict=idx.db.execute("SELECT 1 FROM selection WHERE state='selected' AND (copy=? OR keeper=?)",(a,b)).fetchone()
                    if not conflict:idx.db.execute("INSERT OR REPLACE INTO selection VALUES(?,?,?,'selected','manual')",(b,a,e));idx.db.commit()
                    else:self.status.config(text='Marcação recusada: preserve a referência do grupo.')
            finally:idx.close()
        elif copy and sim:
            if i in self.suggested:self.suggested.pop(i)
            else:self.suggested[i]=True
        self.tree.selection_set(str(i));self.render_tiles()
    def suggest_quality(self):
        if self.busy():return
        if not self.similar or not self.rows or self.kind!='images':self.status.config(text='Abra resultados semelhantes de imagens para sugerir por qualidade.');return
        marks={};swaps=set();rows=list(self.rows);flag=(self.low_resolution.get(),self.small_size.get(),self.low_sharpness.get());token=self.token
        def run():
            if not HEAVY.acquire(timeout=3):return
            try:
                for i,(a,b,_,_) in enumerate(rows):
                    try:
                        ev=compare_pair(a,b,'images',self.active_threshold);g=ev['gemeo_visual'];qa,qb=g['qualidade_a'],g['qualidade_b'];sa,sb=ev['ocrota_sharpness'];
                        if not g['candidato_visual'] and not ev['decoded_rgba_identical']:continue
                        better=(flag[0] and qa['pixels_origem']>qb['pixels_origem']) or (flag[1] and Path(a).stat().st_size>Path(b).stat().st_size) or (flag[2] and sa is not None and sb is not None and sa>sb*1.3)
                        worse=(flag[0] and qa['pixels_origem']<qb['pixels_origem']) or (flag[1] and Path(a).stat().st_size<Path(b).stat().st_size) or (flag[2] and sa is not None and sb is not None and sb>sa*1.3)
                        if better and not worse:marks[i]=True
                        elif worse and not better:marks[i]=True;swaps.add(i)
                    except Exception:pass
                self.events.put(('suggest',(token,marks,swaps)))
            finally:HEAVY.release()
        Thread(target=run,daemon=True).start();self.status.config(text='Sugerindo cópias inferiores; não serão movidas automaticamente.')
    def busy(self):return bool(self._run_active or (self.worker and self.worker.is_alive()))
    def evidence_clean(self):
        self.imgs=[];self.pair_result=None;self.last_evidence=None
        self.left.config(image='',text='Referência');self.right.config(image='',text='Candidata')
        self.yes.state(['disabled']);self.no.state(['disabled'])
    def request_stop(self):
        if self.busy():
            self.stop.set()
            self.phase_label.config(text='Pausando e salvando checkpoint…')
            self.results_message.config(text='Aguarde o checkpoint. Não feche à força.')
    def lock_controls(self,lock):
        # Keep pause/stop usable. All other editing and review actions are gated until final checkpoint.
        if lock:
            self._controls={}
            def walk(w):
                for child in w.winfo_children():
                    if child in self._pause_controls:continue
                    if isinstance(child,(ttk.Button,ttk.Checkbutton,ttk.Combobox,ttk.Entry)):
                        self._controls[child]=tuple(child.state());child.state(['disabled'])
                    elif isinstance(child,(tk.Listbox,tk.Scale)):
                        self._controls[child]=child.cget('state');child.config(state='disabled')
                    walk(child)
            walk(self)
            for w in self._pause_controls:w.state(['!disabled'])
        else:
            for w,old in self._controls.items():
                if not w.winfo_exists():continue
                if isinstance(old,tuple):
                    w.state(['!disabled','!readonly']);w.state(list(old))
                else:w.config(state=old)
            self._controls={}
            for w in self._pause_controls:w.state(['disabled'])
            self.yes.state(['disabled']);self.no.state(['disabled'])
        root=self.winfo_toplevel()
        if hasattr(root,'refresh_menu_state'):root.refresh_menu_state()
    def paint_snapshot(self,view,terminal=False):
        self.last_snapshot=view
        stats=view['stats'];phase=view['phase'];self.phase=phase
        self.update_meter(stats)
        label,main,secondary=phase_view(view)
        if self.stop.is_set() and not terminal:label='Pausando e salvando checkpoint…'
        self.phase_label.config(text=label)
        self.progress.stop();self.content_progress.stop()
        for bar,value in ((self.progress,main['percent']),(self.content_progress,secondary['percent'])):
            if value is None:
                bar.configure(mode='indeterminate')
                if not terminal:bar.start(45)
            else:bar.configure(mode='determinate',value=value)
        self.phase_count.config(text=main['label']);self.secondary_label.config(text=secondary['label'])
        self.status.config(text=progress_text(view))
        if not terminal and self.partial_rows!=view['pairs']:
            self.partial_rows=view['pairs'];self.rows=list(view['pairs']);self.page=0;self.suggested={}
            self.render_tiles()
        if self.busy() and not terminal:
            self.evidence.config(text='Aguarde: resultados parciais de checkpoint, sem ações de arquivos.')
            self.results_message.config(text=('Resultados do checkpoint: '+str(len(view['pairs']))+' pares nesta prévia. A lista completa vem ao terminar.' if view['pairs'] else 'Aguarde o carregamento e a comparação. '+label+'. Nenhum grupo confirmado nesta etapa.'))
        elif terminal:
            self.results_message.config(text=('Pausado. Checkpoint salvo; pressione ▶ para retomar.' if phase=='paused' else 'Rodada terminada. Grupos e sugestões só aparecem quando confirmados.'))
    def finish_run(self,view,error=None):
        if self.worker and self.worker.is_alive():
            self.after(80,lambda:self.finish_run(view,error));return
        self._run_active=False;self.lock_controls(False)
        if view:self.paint_snapshot(view,True)
        if error:
            self.phase='error';self.progress.stop();self.content_progress.stop();self.phase_label.config(text='Interrompido')
            self.status.config(text='Erro: '+error);self.results_message.config(text='Processamento interrompido; veja a mensagem. Checkpoint preservado sempre que confirmado.');self.evidence.config(text='Não há nova conclusão comprovada.')
            return
        if view is None and error is None:
            self.phase='paused';self.progress.stop();self.content_progress.stop();self.phase_label.config(text='Pausado antes de iniciar');self.results_message.config(text='Aguardando retomada; nenhum índice foi criado nesta tentativa.');self.status.config(text='Pausado na fila; pressione Iniciar para retomar.');self.evidence.config(text='Nenhum novo resultado confirmado.');return
        if view:
            stats=view['stats'];self.refresh(bool(not stats['grupos_exatos'] and stats['pares_visuais'] and view['visual_current']))
            if not self.rows and view['phase']=='complete':self.results_message.config(text='Nenhum grupo confirmado neste modo. Confira os contadores e erros; sem alegação de identidade perceptual.')
            self.evidence.config(text=('Selecione um par para comparar.' if self.rows else 'Sem par selecionável nesta rodada.'))

    def browse(self):
        if self.busy():messagebox.showinfo('Em execução','Pause e aguarde o checkpoint desta mesa.');return
        initial=str(self.selected_roots[0] if self.selected_roots else Path.home());p=filedialog.askdirectory(initialdir=initial,mustexist=True,parent=self)
        if p:self.path.set(p);self.choose()
    def choose(self):
        if self.busy():messagebox.showinfo('Em execução','Pause e aguarde o checkpoint desta mesa.');return
        try:p=validate_folder(self.path.get())
        except (OSError,ValueError) as exc:self.status.config(text='Caminho inválido: '+str(exc));return
        if p not in self.selected_roots:self.selected_roots.append(p);self.invalidate_view()
        self.path.set(str(p));self.recent=[str(p)]+[x for x in self.recent if x.casefold()!=str(p).casefold()];self.recent=self.recent[:12];self.path.config(values=self.recent);BASE.mkdir(parents=True,exist_ok=True);self.recent_file.write_text(json.dumps(self.recent,ensure_ascii=False),encoding='utf8');self.redraw_folders();self.status.config(text='Pasta validada e incluída: '+str(p))
    def start(self,rescan=False):
        if not self.selected_roots or self.busy():return
        try:opts=(self.recursive.get(),int(self.minpx.get()) if self.kind=='images' else 0,int(self.maxpx.get()) if self.kind=='images' else 0,self.rotate.get() if self.kind=='images' else False)
        except ValueError:self.status.config(text='Informe os limites de resolução como inteiros.');return
        if min(opts[1:])<0 or (opts[2] and opts[1]>opts[2]):self.status.config(text='Limites de resolução inválidos.');return
        root=list(self.selected_roots);key=hashlib.sha256(json.dumps([self.kind,sorted(str(x).casefold() for x in root),opts]).encode()).hexdigest()[:24];base=BASE/'checkpoints';base.mkdir(parents=True,exist_ok=True);db=base/(self.kind+'-'+key+'.sqlite');self.root_path=root;self.opts=opts;self.db_path=db;self.token+=1;self.pair_result=None;self.yes.config(state='disabled');self.no.config(state='disabled');self.stop.clear();include=self.visual.get();kind=self.kind;threshold=self.threshold.get();self.active_threshold=threshold;self.started=time.monotonic();self._run_active=True;self.consultive_original=None;self.last_snapshot=None;self.partial_rows=None;self.rows=[];self.tree.delete(*self.tree.get_children());self.evidence_clean();self.lock_controls(True);self.render_tiles();self.results_message.config(text='Aguarde o carregamento e o processamento…');self.evidence.config(text='Aguardando dados confirmados do checkpoint.');self.phase_label.config(text='Aguardando vaga de indexação');self.progress.configure(mode='indeterminate');self.progress.start(45)
        def run():
            idx=None;scan=False;heavy=False;terminal=None;failure=None;phase='scan';last=0.;last_phase=None;last_kind=None
            def update(kind=None,*args,force=False):
                nonlocal last,last_phase,last_kind,phase
                if kind=='hashes':phase='hash'
                elif kind=='visuais':phase='fingerprint'
                elif kind in ('comparações','comparacao_inicio'):phase='compare'
                n=time.monotonic()
                if force or phase!=last_phase or kind!=last_kind or n-last>=1.5:
                    last=n;last_phase=phase;last_kind=kind
                    self.events.put(('snapshot',checkpoint_snapshot(idx,phase,include,threshold)))
            try:
                if not wait_slot(SCAN,self.stop):
                    terminal=None;return
                scan=True;idx=Index(db,root,kind,*opts)
                if rescan:idx.refresh_index()
                phase='scan';update(force=True);idx.scan(self.stop.is_set,update)
                if not self.stop.is_set():
                    phase='reconcile';update(force=True);idx.reconcile_missing(self.stop.is_set)
                if not self.stop.is_set():
                    phase='hash';update(force=True);idx.hash_exact(self.stop.is_set,update)
                SCAN.release();scan=False
                if include and not self.stop.is_set():
                    phase='wait_content';update(force=True)
                    if wait_slot(HEAVY,self.stop):
                        heavy=True;phase='fingerprint';update(force=True)
                        idx.visual(self.stop.is_set,update,threshold=threshold);HEAVY.release();heavy=False
                terminal=checkpoint_snapshot(idx,'paused' if self.stop.is_set() else 'complete',include,threshold)
            except Exception as exc:failure=pt_error(exc)
            finally:
                if idx:idx.close()
                if scan:SCAN.release()
                if heavy:HEAVY.release()
                self.events.put(('finished',(terminal,failure)))
        self.worker=Thread(target=run,daemon=True);self.worker.start();self.status.config(text='Fila independente; aguardando vaga ou indexando em lotes.')
    def poll(self):
        try:
            while True:
                k,v=self.events.get_nowait()
                if k in ('error','text') and not self.busy():self.status.config(text=('Erro: ' if k=='error' else '')+v)
                elif k=='snapshot':self.paint_snapshot(v)
                elif k=='finished':self.finish_run(*v)
                elif k=='selection_update':self.status.config(text=v);self.phase_count.config(text=v)
                elif k=='selection_finished':self.finish_selection(*v)
                elif k=='consultive_rank':self.finish_consultive(*v)
                elif k=='excerpt':self.show_excerpt(*v)
                elif k=='pair':self.show_pair(*v)
                elif k=='rank':self.show_rank(*v)
                elif k=='suggest':
                    token,marks,swaps=v
                    if token==self.token:
                        for i in swaps:
                            a,b,e,sim=self.rows[i];self.rows[i]=(b,a,e,sim)
                        self.suggested=marks;self.render_tiles();self.status.config(text=f'{len(marks)} sugestões de revisão, nenhum arquivo marcado para exclusão.')
        except Empty:pass
        self.after(160,self.poll)
    def update_meter(self,stats):
        elapsed=time.strftime('%H:%M:%S',time.gmtime(int(time.monotonic()-getattr(self,'started',time.monotonic()))));self.meter.config(text=f'Pastas restantes: {stats["pendentes"]:,}\nArquivos carregados: {stats["fotos"]:,}\nGrupos idênticos: {stats["grupos_exatos"]:,}\nPares candidatos: {stats["pares_visuais"]:,}\n{elapsed}');self.progress['value']=100*(stats['pastas']-stats['pendentes'])/max(1,stats['pastas']);self.content_progress['value']=100*stats['conteudo_indexado']/max(1,stats['fotos']) if self.visual.get() else 100
    def paginate(self,delta):
        if self.busy():return
        if delta>0 and len(self.rows)<self.page_size:return
        self.page=max(0,self.page+delta);self.refresh(self.similar,False,self.marked)
    def refresh(self,similar,reset=True,marked=False):
        if not self.db_path or self.busy():return
        if reset:self.page=0
        self.similar=similar;self.marked=marked;self.consultive_original=None;idx=self.index()
        try:
            current=idx.db.execute("SELECT v FROM meta WHERE k='threshold'").fetchone()
            if similar and (not current or current[0]!=str(self.active_threshold)):self.rows=[]
            else:self.rows=[(a,b,e,similar) for a,b,e in (idx.selected_pairs(self.page_size,self.page*self.page_size) if marked else (idx.visual_pairs(self.page_size,self.page*self.page_size) if similar else idx.exact_pairs(self.page_size,self.page*self.page_size)))]
        finally:idx.close()
        self.page_label.config(text=f'Página {self.page+1}');self.tree.delete(*self.tree.get_children());self.token+=1;self.suggested={};self.pair_result=None;self.yes.config(state='disabled');self.no.config(state='disabled')
        for i,(a,b,e,sim) in enumerate(self.rows):self.tree.insert('','end',iid=str(i),values=(Path(a).name,Path(b).name,f'distância {e} (candidata)' if sim else ('Marcada · ' if marked else '')+'SHA-256 '+e[:12]))
        self.render_tiles()
        if not self.rows:self.results_message.config(text='Nenhum resultado confirmado nesta página ou modo. Confira os contadores.')
        else:self.results_message.config(text=f'{len(self.rows)} pares nesta página · '+('semelhança não autoriza remoção' if self.similar else 'SHA-256 comprovado; revalidado antes de mover'))
    def auto_select(self):
        if not self.db_path or self.busy():return
        policies={'Arquivo mais antigo':'older','Caminho mais curto':'shorter','Ordem alfabética':'alphabetical','Ordem das pastas':'folder_priority'}
        policy=policies[self.policy.get()];priority=list(self.selected_roots);db,root,kind,opts=self.db_path,self.root_path,self.kind,self.opts
        self.stop.clear();self.token+=1;self._run_active=True;self.evidence_clean();self.lock_controls(True);self.render_tiles()
        self.phase='selection';self.phase_label.config(text='Revalidando SHA-256');self.progress.configure(mode='indeterminate');self.progress.start(45)
        self.phase_count.config(text='Verificando arquivos existentes; nenhuma remoção automática.')
        self.results_message.config(text='Aguarde a seleção. Os arquivos e marcações anteriores permanecem seguros até concluir.')
        self.status.config(text='Validando SHA-256 das cópias; nenhuma remoção automática.')
        def run():
            idx=None;stats=None;error=None
            try:
                idx=Index(db,root,kind,*opts)
                idx.auto_select(policy,priority,self.stop.is_set,lambda n,m,k:self.events.put(('selection_update',f'Validadas {n:,}; marcadas {m:,}; retidas {k:,}.')))
                stats=idx.last_selection_stats
            except InterruptedError:error='Seleção interrompida; marcações anteriores preservadas.'
            except Exception as exc:error=pt_error(exc)
            finally:
                if idx:idx.close()
                self.events.put(('selection_finished',(stats,error)))
        self.worker=Thread(target=run,daemon=True);self.worker.start()
    def finish_selection(self,stats,error):
        if self.worker and self.worker.is_alive():self.after(80,lambda:self.finish_selection(stats,error));return
        self._run_active=False;self.progress.stop();self.content_progress.stop();self.lock_controls(False)
        self.progress.configure(mode='determinate',value=100 if stats else 0)
        self.phase_label.config(text='Seleção revalidada' if stats else 'Seleção interrompida')
        self.phase_count.config(text=f"{stats['examined']:,} examinadas" if stats else 'Sem novo lote confirmado')
        self.status.config(text=(f'{stats["marked"]:,} cópias idênticas validadas e marcadas; {stats["skipped"]:,} retidas; nenhum arquivo movido.' if stats else error or 'Seleção não confirmada.'))
        self.show_marks()
    def show_marks(self):self.refresh(False,True,True)
    def clear_marks(self):
        if not self.db_path or self.busy():return
        idx=self.index()
        try:idx.clear_selection();self.status.config(text='Marcação limpa. Nenhum arquivo alterado.')
        finally:idx.close()
        self.show_marks()
    def unselect(self):
        if not self.marked or self.busy():return
        rows=[self.rows[int(x)][1] for x in self.tree.selection()];idx=self.index()
        try:idx.unselect(rows);self.status.config(text=f'{len(rows)} desmarcadas; arquivos preservados.')
        finally:idx.close()
        self.show_marks()
    def move_marked(self):
        if not self.db_path or self.busy():return
        idx=self.index()
        try:n=idx.selected_count()
        finally:idx.close()
        if not n:return
        if not messagebox.askyesno('Mover cópias marcadas',f'Mover até {min(n,100)} das {n} cópias marcadas para quarentena reversível? Cada arquivo será revalidado; mantenedores não serão movidos.'):return
        idx=self.index()
        try:r=idx.quarantine_selected();self.status.config(text='Lote: '+str(r))
        finally:idx.close()
        self.show_marks()
    def toggle_consultive(self):
        if self.consultive_order.get():
            self.status.config(text="Modo experimental: use Ordenar (neural) em Semelhantes. Somente ordem desta pagina, sem marcar.")
        elif self.consultive_original is not None:
            if self.busy():
                self.after(200,self.toggle_consultive);return
            self.restore_consultive()
        else:self.status.config(text="Modo original; nenhuma ordem consultiva ativa.")
    def restore_consultive(self):
        original=self.consultive_original
        if original is not None and self.apply_consultive_rows([(r,None,"ordem original") for r in original],restore=True):
            self.consultive_original=None
            self.status.config(text="Ordem anterior restaurada; marcas preservadas.")
        else:self.status.config(text="Restauracao abstida: pagina ou checkpoint mudou; nenhuma marcacao alterada.")
    def rank_consultive(self):
        if not self.consultive_order.get() or not self.rows or not self.similar or self.marked or self.busy() or self.kind!="images":return
        self.token+=1;token=self.token;rows=list(self.rows);db=self.db_path;roots=self.root_path;opts=self.opts
        self.stop.clear();self._run_active=True;self.lock_controls(True);self.phase_label.config(text="Ordem consultiva experimental");self.progress.configure(mode="indeterminate");self.progress.start(45);self.status.config(text="Ordenando pagina para revisao humana; nenhum arquivo sera marcado.")
        def work():
            if not HEAVY.acquire(timeout=3):
                self.events.put(("consultive_rank",(token,rows,None)));return
            try:
                from rank_order import rank
                result=rank(rows,db,roots,opts,self.stop.is_set)
                self.events.put(("consultive_rank",(token,rows,result)))
            except Exception:self.events.put(("consultive_rank",(token,rows,None)))
            finally:HEAVY.release()
        self.worker=Thread(target=work,daemon=True);self.worker.start()
    def show_consultive_rank(self,token,original,result):
        if token!=self.token or not self.consultive_order.get() or self.rows!=original or not self.similar or self.marked:return
        if self.busy():
            self.after(100,lambda:self.show_consultive_rank(token,original,result));return
        if not isinstance(result,dict) or result.get("state")!="ranked" or result.get("auto_select") is not False or result.get("autoriza_exclusao") is not False:
            self.status.config(text="Ranking indisponivel/abstido. Ordem e marcas preservadas.");return
        if not self.apply_consultive_rows(result.get("rows")):
            self.status.config(text="Ranking abstido: pagina ou checkpoint nao comprovado. Ordem e marcas preservadas.");return
        if self.consultive_original is None:self.consultive_original=list(original)
        self.status.config(text="Ordem consultiva R3 - apenas esta pagina, nao identidade ou remocao. Pares incertos ao final.")
    def apply_consultive_rows(self,scored,restore=False):
        old=list(self.rows)
        try:
            from rank_order import validated_permutation,readonly_marks
            if not validated_permutation(old,scored,restore):return False
            marks=readonly_marks(self.db_path,self.root_path,self.opts,old)
        except Exception:return False
        new=[r for r,_,_ in scored]
        suggestions={old[i]:v for i,v in self.suggested.items() if 0<=i<len(old)}
        selections={old[int(i)] for i in self.tree.selection() if i.isdigit() and int(i)<len(old)}
        self.token+=1;self._consultive_reordering=True
        try:
            self.rows=new;self.suggested={i:suggestions[r] for i,r in enumerate(new) if r in suggestions};self.tree.delete(*self.tree.get_children());self.pair_result=None;self.yes.config(state="disabled");self.no.config(state="disabled")
            for i,(row,score,reason) in enumerate(scored):
                a,b,e,_=row;label=reason if score is None else "Prioridade consultiva "+format(score,".3f")
                self.tree.insert("","end",iid=str(i),values=(Path(a).name,Path(b).name,label+" | d="+str(e)))
            ids=[str(i) for i,r in enumerate(new) if r in selections]
            if ids:self.tree.selection_set(ids)
            self.render_tiles(marked_override=marks)
        finally:
            self.after_idle(lambda:setattr(self,'_consultive_reordering',False))
        return True
    def finish_consultive(self,token,original,result):
        if self.worker and self.worker.is_alive():self.after(80,lambda:self.finish_consultive(token,original,result));return
        self._run_active=False;self.progress.stop();self.lock_controls(False);self.progress.configure(mode='determinate',value=100 if isinstance(result,dict) and result.get('state')=='ranked' else 0)
        self.phase_label.config(text='Ordem consultiva' if result else 'Ordem não confirmada')
        self.show_consultive_rank(token,original,result)
    def rank_page(self):
        if self.kind=='images' and self.consultive_order.get():return self.rank_consultive()
        if not self.rows or self.busy() or not self.similar:return
        idx=self.index()
        try:accepted=Feedback(idx.db,self.kind).state()
        finally:idx.close()
        if not accepted:self.status.config(text='Sem modelo aceito: confirme/rejeite exemplos independentes primeiro.');return
        token=self.token;rows=list(self.rows);kind=self.kind;db=self.db_path;root=self.root_path
        self.status.config(text='Ordenando esta página por confiança; evidência de somente leitura.')
        def work():
            if not HEAVY.acquire(timeout=3):self.events.put(('text','Outra mesa está analisando conteúdo; tente após o checkpoint.'));return
            idx=None;scored=[]
            try:
                idx=Index(db,root,kind,*self.opts);model=Feedback(idx.db,kind)
                for row in rows:
                    a,b,_,_=row
                    try:score=model.predict(features(compare_pair(a,b,kind,self.active_threshold),kind))
                    except Exception:score=None
                    scored.append((row,score))
                scored.sort(key=lambda r:-r[1] if r[1] is not None else 1);self.events.put(('rank',(token,scored)))
            finally:
                if idx:idx.close()
                HEAVY.release()
        Thread(target=work,daemon=True).start()
    def show_rank(self,token,scored):
        if token!=self.token:return
        self.rows=[r for r,_ in scored];self.tree.delete(*self.tree.get_children());self.pair_result=None
        for i,(row,s) in enumerate(scored):
            a,b,e,_=row;self.tree.insert('','end',iid=str(i),values=(Path(a).name,Path(b).name,f'Neural {s:.1%} | d={e}' if s is not None else f'sem escore | d={e}'))
        self.render_tiles();self.status.config(text='Página ordenada por confiança neural. Não comprova identidade nem autoriza remoção.')
    def preview(self,_=None):
        if self.busy() or self._consultive_reordering:return
        cur=self.tree.selection()
        if not cur:return
        a,b,_,_=self.rows[int(cur[0])];self.token+=1;token=self.token;kind=self.kind;self.pair_result=None;self.yes.config(state='disabled');self.no.config(state='disabled');self.evidence.config(text='Calculando evidências comparativas...')
        def task():
            if not HEAVY.acquire(timeout=3):self.events.put(('pair',(token,a,b,None,None,None,'Análise pesada em outra mesa; selecione de novo.')));return
            try:
                ev=compare_pair(a,b,kind,self.active_threshold);key='|'.join(sorted((digest(a),digest(b))));previews=[]
                for p in (a,b):
                    if kind=='documents':previews.append(document_text(p)[:450]);continue
                    if kind=='videos':im=Image.fromarray(video_signature(p)[2]);
                    else:
                        with Image.open(p) as raw:
                            if raw.width*raw.height>50_000_000:raise ValueError('imagem grande')
                            im=ImageOps.exif_transpose(raw).copy()
                    im.thumbnail((276,150));previews.append(im)
                self.events.put(('pair',(token,a,b,ev,key,previews,None)))
            except Exception as exc:self.events.put(('pair',(token,a,b,None,None,None,pt_error(exc))))
            finally:HEAVY.release()
        Thread(target=task,daemon=True).start()
    def show_pair(self,token,a,b,ev,key,previews,error):
        if self.busy() or token!=self.token:return
        self.imgs=[]
        if error:self.evidence.config(text='Comparação adicional indisponível: '+error);return
        for w,p,img in zip((self.left,self.right),(a,b),previews):
            if isinstance(img,str):w.config(image='',text=Path(p).name+'\n'+img)
            else:photo=ImageTk.PhotoImage(img);self.imgs.append(photo);w.config(image=photo,text=Path(p).name,compound='top')
        x=features(ev,self.kind);idx=self.index()
        try:score=Feedback(idx.db,self.kind).predict(x)
        finally:idx.close()
        self.last_evidence=ev; basic=('Pixels idênticos: '+str(pt_value(ev.get('decoded_rgba_identical')))+' · diferença '+f'{ev.get("normalized_pixel_mae",0):.1%}' if self.kind=='images' else ('Amostras: '+str(ev['sample_distances']) if self.kind=='videos' else 'Texto normalizado idêntico: '+str(pt_value(ev['normalized_text_identical']))));self.evidence.config(text=basic+(' · Neural: aguardando exemplos' if score is None else f' · Neural: sugestão {score:.1%}')); self.pair_result=(key,x);self.yes.config(state='normal');self.no.config(state='normal')
    def choose_excerpt(self):
        if not self.db_path or self.busy():
            self.status.config(text='Indexe as pastas autorizadas primeiro.');return
        a=filedialog.askopenfilename(title='Trecho: arquivo A ja indexado',initialdir=str(self.selected_roots[0]))
        if not a:return
        b=filedialog.askopenfilename(title='Trecho: arquivo B ja indexado',initialdir=str(self.selected_roots[0]))
        if b:self.start_excerpt(a,b)
    def start_excerpt(self,a,b):
        if not self.db_path or self.busy():return
        self.token+=1;token=self.token;db,roots,kind,opts=self.db_path,self.root_path,self.kind,self.opts
        self.last_excerpt=None
        self.status.config(text='Comparando trecho selecionado; sem autorizacao de mover.')
        def work():
            idx=None;heavy=False
            try:
                if not HEAVY.acquire(timeout=3):raise ValueError('analise ocupada')
                heavy=True;idx=Index(db,roots,kind,*opts);ev=compare_indexed(idx,a,b);imgs=excerpt_previews(idx,a,b,ev)
                self.events.put(('excerpt',(token,a,b,ev,imgs,None)))
            except Exception as exc:self.events.put(('excerpt',(token,a,b,None,None,pt_error(exc))))
            finally:
                if idx:idx.close()
                if heavy:HEAVY.release()
        Thread(target=work,daemon=True).start()
    def show_excerpt(self,token,a,b,ev,imgs,error):
        if self.busy() or token!=self.token:return
        if error:self.status.config(text='Trecho nao confirmado: '+error);return
        self.last_excerpt=ev
        win=tk.Toplevel(self);win.title('Trecho / recorte - somente revisao');win.geometry('720x510')
        pane=ttk.Frame(win,padding=5);pane.pack(fill='both',expand=True);win.images=[]
        for p,img in zip((a,b),imgs):
            label=ttk.Label(pane,text=Path(p).name,wraplength=310,anchor='center',compound='top')
            if isinstance(img,str):label.config(text=Path(p).name+'\n'+img)
            else:
                photo=ImageTk.PhotoImage(img);win.images.append(photo);label.config(image=photo)
            label.pack(side='left',fill='both',expand=True)
        ttk.Label(win,text='Candidato a trecho' if ev['state']=='candidato_trecho' else 'Inconclusivo',style='Acende.TLabel').pack()
        ttk.Label(win,text=json.dumps(pt_value(ev),ensure_ascii=False),wraplength=690,padding=6).pack(fill='x')
        ttk.Label(win,text='Somente revisao. Nao marca, move ou exclui nenhum arquivo.').pack()
        ttk.Button(win,text='Fechar',command=win.destroy).pack()
        self.status.config(text='Trecho analisado; nenhuma marcacao de quarentena foi modificada.')
    def detail(self):
        if self.busy():return
        if self.last_evidence is not None:messagebox.showinfo('Evidências comparativas',json.dumps(pt_value(self.last_evidence),ensure_ascii=False,indent=2))
    def teach(self,y):
        if not self.pair_result or self.busy():return
        key,x=self.pair_result;idx=self.index()
        try:r=Feedback(idx.db,self.kind).add(key,x,y);self.status.config(text='Aprendizado local: '+json.dumps(pt_value(r),ensure_ascii=False))
        except Exception as exc:self.status.config(text='Aprendizado não aceito: '+pt_error(exc))
        finally:idx.close()
    def move(self):
        if self.busy():return
        selected=self.tree.selection()
        if not selected or not self.db_path:return
        a,b,e,sim=self.rows[int(selected[0])]
        if sim:messagebox.showinfo('Revisão','Semelhança não comprova cópia exata. Nenhuma remoção permitida.');return
        if not messagebox.askyesno('Confirme cópia exata',f'Manter: {a}\nMover para quarentena reversível: {b}\nOs dois hashes serão verificados novamente.'):return
        idx=self.index()
        try:self.status.config(text='Cópia movida: '+idx.quarantine_exact(a,b))
        except Exception as exc:messagebox.showerror('Nada confirmado',str(exc))
        finally:idx.close()
        self.refresh(False)
    def receipts(self):
        if not self.db_path or self.busy():return
        win=tk.Toplevel(self);win.title('Recibos de quarentena');win.geometry('780x400');tree=ttk.Treeview(win,columns=('p','s'),show='headings');tree.heading('p',text='Original');tree.heading('s',text='Estado');tree.column('p',width=560);tree.pack(fill='both',expand=True);idx=self.index()
        try:
            for i,p,d,s in idx.quarantine_items():tree.insert('','end',iid=str(i),values=(p,ESTADOS.get(s,s)))
        finally:idx.close()
        def restore():
            sel=tree.selection()
            if not sel or not messagebox.askyesno('Restaurar','Restaurar o selecionado sem sobrescrever arquivos?'):return
            idx=self.index()
            try:self.status.config(text='Restaurado: '+idx.restore(int(sel[0])));win.destroy();self.refresh(False)
            except Exception as exc:messagebox.showerror('Restauração não confirmada',str(exc))
            finally:idx.close()
        ttk.Button(win,text='Restaurar selecionado',command=restore).pack()

class App(tk.Tk):
    def __init__(self):
        set_identity();super().__init__();self.title('MegaVisi R1.4 • estúdio de comparação');self.geometry('1320x850');self.configure(bg='#070f0d');self.minsize(900,650);install_chrome_icon(self,Path(__file__).parent)
        style=ttk.Style(self);style.theme_use('clam');style.configure('TFrame',background='#101d17');style.configure('TLabelframe',background='#101d17',bordercolor='#426f32',relief='solid');style.configure('TLabelframe.Label',background='#101d17',foreground='#b5fb36');style.configure('Horizontal.TProgressbar',background='#b5fb36',troughcolor='#183328',bordercolor='#426f32',lightcolor='#b5fb36',darkcolor='#77ab25');style.configure('TLabel',background='#101d17',foreground='#e6f9e7');style.configure('TButton',padding=4,foreground='#d8ffd0',background='#20392b',bordercolor='#426f32');style.map('TButton',background=[('disabled','#172a20'),('active','#76a92f')],foreground=[('disabled','#68836e'),('active','#081307')]);style.configure('TNotebook',background='#070f0d');style.configure('TNotebook.Tab',padding=(20,8),background='#183328',foreground='#d8ffd0');style.map('TNotebook.Tab',background=[('selected','#b5fb36')],foreground=[('selected','#0a1605')]);style.configure('Treeview',background='#13261d',fieldbackground='#13261d',foreground='#e6f9e7',rowheight=26);style.map('Treeview',background=[('selected','#b5fb36')],foreground=[('selected','#0a1605')]);style.configure('Treeview.Heading',background='#294830',foreground='#caff72');style.configure('TMenubutton',background='#1b3828',foreground='#d8ffd0',arrowcolor='#b5fb36',bordercolor='#426f32',padding=(9,5));style.map('TMenubutton',background=[('active','#355638')],foreground=[('disabled','#68836e'),('active','#e7ffb5')]);style.configure('Partial.TLabel',background='#13291c',foreground='#cfeecf',padding=4,borderwidth=1,relief='solid');style.configure('TCheckbutton',background='#101d17',foreground='#d8ffd0');style.map('TCheckbutton',background=[('disabled','#172a20'),('active','#223d2a')],foreground=[('disabled','#8ba990')]);style.configure('TCombobox',fieldbackground='#172a20',foreground='#e6f9e7',selectbackground='#b5fb36',selectforeground='#0a1605');style.configure('TEntry',fieldbackground='#172a20',foreground='#e6f9e7');style.configure('Acende.TLabel',foreground='#b5fb36',background='#101d17')
        header=ttk.Frame(self,padding=6);header.pack(fill='x');label=ttk.Label(header,text='MEGAVISI  ◇  COMPARAÇÃO INTELIGENTE',font=('Segoe UI',17,'bold'),style='Acende.TLabel');label.pack(side='left');configure_native_shell(self,header,label,self.shutdown);self.menu_row=ttk.Frame(self,padding=(4,0));self.menu_row.pack(fill='x');notebook=ttk.Notebook(self);notebook.pack(fill='both',expand=True);self.mesas={}
        for k,lab in LABELS.items():m=Mesa(notebook,k);self.mesas[k]=m;notebook.add(m,text=lab)
        self.notebook=notebook;self.menu_actions=[];self.add_menus();self.notebook.bind('<<NotebookTabChanged>>',lambda e:self.refresh_menu_state());self.refresh_menu_state()
        self.protocol('WM_DELETE_WINDOW',self.shutdown)
    def current_mesa(self):return self.mesas[list(LABELS)[self.notebook.index('current')]]
    def add_menus(self):
        menu=self.menu_row
        options={'Arquivo':[('Adicionar pasta','browse'),('Iniciar / retomar','start'),('Pausar',None),('Reindexar',None)],'Editar':[('Desmarcar','unselect'),('Limpar marcação','clear_marks')],'Visualizar':[('Idênticas',None),('Semelhantes',None),('Marcadas','show_marks')],'Ferramentas':[('Seleção automática','auto_select'),('Sugerir qualidade','suggest_quality'),('Ordenar por rede neural','rank_page')],'Ações':[('Mover cópia exata','move'),('Mover lote marcado','move_marked'),('Restaurar','receipts')]}
        def action(label,method):
            m=self.current_mesa()
            if label=='Pausar':return m.request_stop()
            if m.busy():return
            if method:return getattr(m,method)()
            if label=='Reindexar':return m.start(True)
            if label=='Idênticas':return m.refresh(False)
            if label=='Semelhantes':return m.refresh(True)
        for name,entries in options.items():
            btn=ttk.Menubutton(menu,text=name);btn.pack(side='left');sub=tk.Menu(btn,tearoff=False,bg='#173728',fg='#d8ffd0',activebackground='#b5fb36',activeforeground='#091205')
            for label,method in entries:
                sub.add_command(label=label,command=lambda label=label,method=method:action(label,method));self.menu_actions.append((sub,sub.index('end'),label))
            btn.configure(menu=sub)
        def submenu(name):
            b=ttk.Menubutton(menu,text=name);b.pack(side='left');sub=tk.Menu(b,tearoff=False,bg='#173728',fg='#d8ffd0',activebackground='#b5fb36');b.configure(menu=sub);return sub
        option=submenu('Opções')
        for i,lab in enumerate(('Filtro de similaridade','Carregador','Seleção automática')):option.add_command(label=lab,command=lambda i=i:self.current_mesa().options.select(i))
        win=submenu('Janela')
        for i,label in enumerate(LABELS.values()):win.add_command(label=label,command=lambda i=i:self.notebook.select(i))
        help_menu=submenu('Ajuda');help_menu.add_command(label='Como usar',command=lambda:messagebox.showinfo('MegaVisi • Como usar','1. Adicione as pastas e escolha Iniciar.\n2. Aguarde indexação, hashes e comparação do conteúdo (se habilitada).\n3. Grupos parciais aparecem por checkpoint; ações ficam bloqueadas durante o processamento.\n4. Pause ou pare para salvar o checkpoint e retome depois.\n5. Apenas SHA-256 e confirmação autorizam mover uma cópia exata; semelhança é sugestão.'));
    def refresh_menu_state(self):
        try:active=self.current_mesa().busy()
        except (tk.TclError,IndexError):return
        for sub,i,name in self.menu_actions:sub.entryconfigure(i,state=('normal' if (active==(name=='Pausar')) else 'disabled'))
    def shutdown(self):
        if any(m.busy() for m in self.mesas.values()):
            for m in self.mesas.values():m.stop.set()
            self.after(250,self.shutdown);return
        self.destroy()

if __name__=='__main__':App().mainloop()
