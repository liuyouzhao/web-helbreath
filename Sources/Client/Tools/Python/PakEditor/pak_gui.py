from __future__ import annotations

import sys
from pathlib import Path
import tkinter as tk
from tkinter import filedialog, messagebox, ttk

# Ensure local imports work when launched via batch
sys.path.insert(0, str(Path(__file__).parent))

import pak_extract  # type: ignore
import pak_build    # type: ignore
import pak_patch    # type: ignore


class PakEditorApp(tk.Tk):
    def __init__(self) -> None:
        super().__init__()
        self.title("Helbreath PakEditor")
        self.geometry("720x520")
        self.minsize(640, 440)

        self._build_ui()

    def _build_ui(self) -> None:
        nb = ttk.Notebook(self)
        nb.pack(fill=tk.BOTH, expand=True)

        # Extract tab
        self.tab_extract = ttk.Frame(nb)
        nb.add(self.tab_extract, text="Extract")
        self._build_extract_tab(self.tab_extract)

        # Build tab
        self.tab_build = ttk.Frame(nb)
        nb.add(self.tab_build, text="Build")
        self._build_build_tab(self.tab_build)

        # Patch tab
        self.tab_patch = ttk.Frame(nb)
        nb.add(self.tab_patch, text="Patch")
        self._build_patch_tab(self.tab_patch)

        # Log
        frm_log = ttk.Frame(self)
        frm_log.pack(fill=tk.BOTH, expand=False)
        ttk.Label(frm_log, text="Output:").pack(anchor=tk.W, padx=8, pady=(8,0))
        self.txt = tk.Text(frm_log, height=10)
        self.txt.pack(fill=tk.BOTH, expand=True, padx=8, pady=8)

    def _build_extract_tab(self, parent: ttk.Frame) -> None:
        frm = ttk.Frame(parent)
        frm.pack(fill=tk.BOTH, expand=True, padx=10, pady=10)

        self.pak_path_var = tk.StringVar()
        self.index_var = tk.StringVar(value="0")
        self.out_dir_var = tk.StringVar(value=str(Path.cwd() / "extracted"))

        # Pak chooser
        row1 = ttk.Frame(frm); row1.pack(fill=tk.X, pady=4)
        ttk.Label(row1, text="PAK file:").pack(side=tk.LEFT)
        ttk.Entry(row1, textvariable=self.pak_path_var).pack(side=tk.LEFT, fill=tk.X, expand=True, padx=6)
        ttk.Button(row1, text="Browse...", command=self._browse_pak).pack(side=tk.LEFT)

        # Index / out
        row2 = ttk.Frame(frm); row2.pack(fill=tk.X, pady=4)
        ttk.Label(row2, text="Index:").pack(side=tk.LEFT)
        ttk.Entry(row2, width=8, textvariable=self.index_var).pack(side=tk.LEFT, padx=6)
        ttk.Label(row2, text="Output dir:").pack(side=tk.LEFT, padx=(12,0))
        ttk.Entry(row2, textvariable=self.out_dir_var).pack(side=tk.LEFT, fill=tk.X, expand=True, padx=6)
        ttk.Button(row2, text="Browse...", command=self._browse_outdir).pack(side=tk.LEFT)

        # Actions
        row3 = ttk.Frame(frm); row3.pack(fill=tk.X, pady=8)
        ttk.Button(row3, text="List Images", command=self._list_images).pack(side=tk.LEFT)
        ttk.Button(row3, text="Extract First BMP", command=self._extract).pack(side=tk.LEFT, padx=8)

    def _build_build_tab(self, parent: ttk.Frame) -> None:
        frm = ttk.Frame(parent)
        frm.pack(fill=tk.BOTH, expand=True, padx=10, pady=10)

        self.out_pak_var = tk.StringVar(value=str(Path.cwd() / "out.pak"))
        self.bmp_list: list[Path] = []
        self.bmp_list_var = tk.StringVar(value="(no files selected)")

        row1 = ttk.Frame(frm); row1.pack(fill=tk.X, pady=4)
        ttk.Label(row1, text="Output PAK:").pack(side=tk.LEFT)
        ttk.Entry(row1, textvariable=self.out_pak_var).pack(side=tk.LEFT, fill=tk.X, expand=True, padx=6)
        ttk.Button(row1, text="Browse...", command=self._browse_outpak).pack(side=tk.LEFT)

        row2 = ttk.Frame(frm); row2.pack(fill=tk.X, pady=4)
        ttk.Button(row2, text="Select BMPs...", command=self._choose_bmps).pack(side=tk.LEFT)
        ttk.Label(row2, textvariable=self.bmp_list_var, wraplength=560, justify=tk.LEFT).pack(side=tk.LEFT, padx=8)

        row3 = ttk.Frame(frm); row3.pack(fill=tk.X, pady=8)
        ttk.Button(row3, text="Build PAK", command=self._build_pak).pack(side=tk.LEFT)

    def _build_patch_tab(self, parent: ttk.Frame) -> None:
        frm = ttk.Frame(parent)
        frm.pack(fill=tk.BOTH, expand=True, padx=10, pady=10)

        self.patch_pak_var = tk.StringVar()
        self.patch_idx_var = tk.StringVar(value="0")
        self.patch_bmp_var = tk.StringVar()

        r1 = ttk.Frame(frm); r1.pack(fill=tk.X, pady=4)
        ttk.Label(r1, text="Target PAK:").pack(side=tk.LEFT)
        ttk.Entry(r1, textvariable=self.patch_pak_var).pack(side=tk.LEFT, fill=tk.X, expand=True, padx=6)
        ttk.Button(r1, text="Browse...", command=self._browse_patch_pak).pack(side=tk.LEFT)

        r2 = ttk.Frame(frm); r2.pack(fill=tk.X, pady=4)
        ttk.Label(r2, text="Image index:").pack(side=tk.LEFT)
        ttk.Entry(r2, width=8, textvariable=self.patch_idx_var).pack(side=tk.LEFT, padx=6)

        r3 = ttk.Frame(frm); r3.pack(fill=tk.X, pady=4)
        ttk.Label(r3, text="New BMP:").pack(side=tk.LEFT)
        ttk.Entry(r3, textvariable=self.patch_bmp_var).pack(side=tk.LEFT, fill=tk.X, expand=True, padx=6)
        ttk.Button(r3, text="Browse...", command=self._browse_patch_bmp).pack(side=tk.LEFT)

        r4 = ttk.Frame(frm); r4.pack(fill=tk.X, pady=8)
        ttk.Button(r4, text="Patch In-Place", command=self._do_patch).pack(side=tk.LEFT)

    # Browse helpers
    def _browse_pak(self) -> None:
        p = filedialog.askopenfilename(title="Select PAK", filetypes=[("PAK", "*.pak"), ("All", "*.*")])
        if p:
            self.pak_path_var.set(p)

    def _browse_outdir(self) -> None:
        p = filedialog.askdirectory(title="Select output directory")
        if p:
            self.out_dir_var.set(p)

    def _browse_outpak(self) -> None:
        p = filedialog.asksaveasfilename(title="Save PAK as", defaultextension=".pak", filetypes=[("PAK", "*.pak")])
        if p:
            self.out_pak_var.set(p)

    def _choose_bmps(self) -> None:
        files = filedialog.askopenfilenames(title="Select BMP files", filetypes=[("BMP", "*.bmp"), ("All", "*.*")])
        if files:
            self.bmp_list = [Path(x) for x in files]
            self.bmp_list_var.set(
                ", ".join([p.name for p in self.bmp_list]) if self.bmp_list else "(no files selected)"
            )

    # Actions
    def _list_images(self) -> None:
        pak = self.pak_path_var.get().strip()
        if not pak:
            messagebox.showerror("Error", "Please select a PAK file")
            return
        try:
            total, directory = pak_extract.list_images(pak)
            self._log(f"Total images: {total}\n")
            for i, start, aux in directory[:200]:
                self._log(f"{i:5d}  start={start:10d}  aux={aux:10d}\n")
        except Exception as e:
            messagebox.showerror("List failed", str(e))

    def _extract(self) -> None:
        pak = self.pak_path_var.get().strip()
        if not pak:
            messagebox.showerror("Error", "Please select a PAK file")
            return
        try:
            idx = int(self.index_var.get().strip())
        except Exception:
            messagebox.showerror("Error", "Index must be an integer")
            return
        out_dir = self.out_dir_var.get().strip()
        try:
            info = pak_extract.image_info(pak, idx)
            self._log(f"Image info: {info}\n")
            out = pak_extract.extract_first_bmp(pak, idx, out_dir)
            self._log(f"Extracted: {out}\n")
        except Exception as e:
            messagebox.showerror("Extract failed", str(e))

    def _build_pak(self) -> None:
        if not self.bmp_list:
            messagebox.showerror("Error", "Please select BMP files")
            return
        out_pak = self.out_pak_var.get().strip()
        if not out_pak:
            messagebox.showerror("Error", "Please choose an output pak path")
            return
        try:
            pak_build.build_minimal_pak(out_pak, [str(p) for p in self.bmp_list])
            self._log(f"Wrote: {out_pak}\n")
            messagebox.showinfo("Success", f"Wrote: {out_pak}")
        except Exception as e:
            messagebox.showerror("Build failed", str(e))

    # Patch helpers
    def _browse_patch_pak(self) -> None:
        p = filedialog.askopenfilename(title="Select PAK", filetypes=[("PAK", "*.pak"), ("All", "*.*")])
        if p:
            self.patch_pak_var.set(p)

    def _browse_patch_bmp(self) -> None:
        p = filedialog.askopenfilename(title="Select BMP", filetypes=[("BMP", "*.bmp"), ("All", "*.*")])
        if p:
            self.patch_bmp_var.set(p)

    def _do_patch(self) -> None:
        pak = self.patch_pak_var.get().strip()
        bmp = self.patch_bmp_var.get().strip()
        if not pak or not bmp:
            messagebox.showerror("Error", "Please select a PAK and BMP")
            return
        try:
            idx = int(self.patch_idx_var.get().strip())
        except Exception:
            messagebox.showerror("Error", "Index must be an integer")
            return
        try:
            pak_patch.patch_bmp_in_place(pak, idx, bmp)
            self._log("Patched successfully.\n")
            messagebox.showinfo("Success", "Patched successfully.")
        except Exception as e:
            messagebox.showerror("Patch failed", str(e))

    def _log(self, msg: str) -> None:
        self.txt.insert(tk.END, msg)
        self.txt.see(tk.END)


if __name__ == "__main__":
    app = PakEditorApp()
    app.mainloop()


