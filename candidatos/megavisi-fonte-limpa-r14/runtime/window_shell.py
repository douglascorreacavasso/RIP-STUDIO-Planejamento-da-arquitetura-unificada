"""Client-drawn header on a normal Windows taskbar window; no shell replacement."""
import os,sys,ctypes
from pathlib import Path
import tkinter as tk
from tkinter import ttk

def set_identity():
    if sys.platform=='win32':
        try:ctypes.windll.shell32.SetCurrentProcessExplicitAppUserModelID("Douglas.MegaVisi.FonteLimpa")
        except (OSError,AttributeError):pass

def install_chrome_icon(root,base):
    base=Path(base);root.icon_status='fallback'
    if sys.platform=='win32':
        try:
            from vizi_icon import load_local_icon
            if load_local_icon(root,base/'icone-candidato.ico'):root.icon_status='native_loaded'
        except (OSError,ValueError,tk.TclError,ImportError):pass
    png=base/'logo.png'
    if png.is_file():
        try:
            import hashlib
            if hashlib.sha256(png.read_bytes()).hexdigest()!='5811164d719b6358fa942cc22c3de7362eb5b96d8dc7c229ca50eb5ec397c2ca':return
            from PIL import Image,ImageTk
            with Image.open(png) as src:im=src.convert('RGBA');im.thumbnail((32,32))
            root._megavisi_icon=ImageTk.PhotoImage(im,master=root)
            if root.icon_status!='native_loaded':root.iconphoto(True,root._megavisi_icon)
        except (OSError,tk.TclError):pass

def configure_native_shell(root,header,title,close):
    # Keep taskbar, owner lifecycle and resizing; Windows caption and native menu are removed.
    # Apply after the Tk outer native window exists (not its child HWND).
    def suppress_caption():
        if sys.platform!='win32':return
        from ctypes import wintypes as W
        u=ctypes.windll.user32
        u.GetAncestor.argtypes=[W.HWND,W.UINT];u.GetAncestor.restype=W.HWND
        h=u.GetAncestor(root.winfo_id(),2) or root.winfo_id()
        get=u.GetWindowLongPtrW;set_=u.SetWindowLongPtrW
        get.argtypes=[W.HWND,ctypes.c_int];get.restype=ctypes.c_ssize_t
        set_.argtypes=[W.HWND,ctypes.c_int,ctypes.c_ssize_t];set_.restype=ctypes.c_ssize_t
        style=get(h,-16)
        # remove caption only, not the taskbar or resize frame.
        set_(h,-16,style&~0x00C00000)
        u.SetWindowPos.argtypes=[W.HWND,W.HWND,ctypes.c_int,ctypes.c_int,ctypes.c_int,ctypes.c_int,W.UINT]
        u.SetWindowPos(h,None,0,0,0,0,0x0020|0x0001|0x0002|0x0004|0x0010)
        root._caption_removed=(get(h,-16)&0x00C00000)==0
    root.update_idletasks();suppress_caption();root.after_idle(suppress_caption)
    def maximize():
        root.state('normal' if root.state()=='zoomed' else 'zoomed')
        root.after_idle(suppress_caption)
    def begin(e):root._drag=(e.x_root-root.winfo_x(),e.y_root-root.winfo_y())
    def move(e):
        if root.state()=='normal' and hasattr(root,'_drag'):
            root.geometry(f"{e.x_root-root._drag[0]:+d}{e.y_root-root._drag[1]:+d}")
    for w in (header,title):
        w.bind('<ButtonPress-1>',begin);w.bind('<B1-Motion>',move);w.bind('<Double-Button-1>',lambda e:maximize())
    if getattr(root,'_megavisi_icon',None):ttk.Label(header,image=root._megavisi_icon).pack(side='left',before=title,padx=(0,8))
    ttk.Button(header,text='×',width=3,command=close).pack(side='right',padx=(3,0))
    ttk.Button(header,text='□',width=3,command=maximize).pack(side='right',padx=3)
    ttk.Button(header,text='−',width=3,command=root.iconify).pack(side='right',padx=3)
    ttk.Label(header,text='R1.4 · OTA / OCROTA · NEURONA').pack(side='right',padx=8)
    root.bind('<Map>',lambda ev:root.after_idle(suppress_caption) if ev.widget==root else None)
