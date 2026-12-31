using System;
using System.IO;
using System.Diagnostics;
using System.Security.Cryptography;
using System.Windows.Forms;
using System.Reflection;
[assembly: AssemblyTitle("MegaVisi — Fonte Limpa")]
[assembly: AssemblyProduct("MegaVisi")]
[assembly: AssemblyDescription("Launcher local de fonte limpa R1.4; sem rede e sem argumentos externos")]
[assembly: AssemblyVersion("1.4.0.0")]
[assembly: AssemblyFileVersion("1.4.0.0")]
internal static class MegaVisiLauncher {
    private const string Python = @"C:\Python314\pythonw.exe";
    private const string AppSha256 = "c490728a4d2aa64ecad926efcf05ff2a6201b82a17c66c0456b3487e1df24cfd";
    [STAThread] static void Main() {
        try {
            string home=Path.GetFullPath(AppDomain.CurrentDomain.BaseDirectory);
            string app=Path.Combine(home,"app.py");
            foreach (string f in new []{app,Python}) {
                if(!File.Exists(f)||(File.GetAttributes(f)&FileAttributes.ReparsePoint)!=0)
                    throw new InvalidDataException("Fonte ou Python local indisponível.");
            }
            using(var h=SHA256.Create()) using(var stream=File.OpenRead(app)) {
                string digest=BitConverter.ToString(h.ComputeHash(stream)).Replace("-","").ToLowerInvariant();
                if(!String.Equals(digest,AppSha256,StringComparison.Ordinal))
                    throw new InvalidDataException("A fonte mudou: revise a versão antes de abrir.");
            }
            var info=new ProcessStartInfo(Python,"-B \""+app+"\"") {
                WorkingDirectory=home,UseShellExecute=false,CreateNoWindow=true
            };
            Process.Start(info);
        } catch(Exception e) {
            MessageBox.Show(e.Message,"MegaVisi — fonte limpa",MessageBoxButtons.OK,MessageBoxIcon.Warning);
        }
    }
}
