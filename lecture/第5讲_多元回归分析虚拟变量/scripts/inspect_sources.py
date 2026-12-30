"""Inspect textbook PDFs (Ch.7 exercises & units) and verify OLS numbers against Stata datasets."""
import os
import pathlib
import numpy as np
import pandas as pd
import pymupdf
from scipy.stats import t as t_dist, f as f_dist

# 教材 PDF 与 Stata 数据集不在仓库内，默认取仓库上一级目录（与本仓库同级的
# 《计量经济学》资料夹），可用环境变量 ECON_DATA_DIR 覆盖。
BASE = pathlib.Path(os.environ.get("ECON_DATA_DIR") or
                    pathlib.Path(__file__).resolve().parents[4])
DATA_DIR = BASE / "Data Sets- STATA"

def find_pdf_pages(pdf_path: pathlib.Path, keywords: list[str], max_hits: int = 8):
    doc = pymupdf.open(pdf_path)
    print(f"\n=== PDF: {pdf_path.name} (pages={len(doc)}) ===")
    for kw in keywords:
        hits = []
        for i, page in enumerate(doc):
            txt = page.get_text("text")
            if kw in txt:
                hits.append(i + 1)
                if len(hits) >= max_hits:
                    break
        print(f"  keyword '{kw}' -> pages {hits}")
    return doc

def dump_pages(doc, pages: list[int], label: str):
    print(f"\n--- Dump {label} ---")
    for p in pages:
        if 1 <= p <= len(doc):
            print(f"[Page {p}]")
            print(doc[p - 1].get_text("text"))

def ols(df: pd.DataFrame, y_col: str, x_cols: list[str], cond=None):
    sub = df.copy()
    if cond is not None:
        sub = sub[cond]
    sub = sub[[y_col] + x_cols].dropna()
    y = sub[y_col].to_numpy(dtype=float)
    X = np.column_stack([np.ones(len(sub))] + [sub[c].to_numpy(dtype=float) for c in x_cols])
    n, p = X.shape
    k = p - 1
    df_res = n - p
    beta, _, _, _ = np.linalg.lstsq(X, y, rcond=None)
    resid = y - X @ beta
    ssr = float(resid @ resid)
    sst = float(np.sum((y - y.mean()) ** 2))
    r2 = 1.0 - ssr / sst
    adj_r2 = 1.0 - (1.0 - r2) * (n - 1) / df_res
    sigma2 = ssr / df_res
    cov = sigma2 * np.linalg.inv(X.T @ X)
    se = np.sqrt(np.diag(cov))
    return {
        "n": n, "k": k, "df": df_res,
        "names": ["const"] + x_cols,
        "beta": beta, "se": se, "t": beta / se,
        "ssr": ssr, "sst": sst, "r2": r2, "adj_r2": adj_r2,
        "sigma": np.sqrt(sigma2), "cov": cov,
    }

def print_ols(title: str, res: dict):
    print(f"\n*** {title} (n={res['n']}, df={res['df']}, R2={res['r2']:.4f}, adjR2={res['adj_r2']:.4f}, SSR={res['ssr']:.4f}) ***")
    for name, b, s, tval in zip(res["names"], res["beta"], res["se"], res["t"]):
        print(f"  {name:18s}: b={b:10.5f}, se={s:9.5f}, t={tval:8.3f}")

# 1. Inspect PDFs for Ch7 exercises & key equations
cn_doc = find_pdf_pages(BASE / "计量经济学导论_中文第四版_伍德里奇(费剑平译校)(1).pdf", ["带有定性信息的", "习题", "7.10", "nwifeinc", "8.4"])
en_doc = find_pdf_pages(BASE / "IE6.pdf", ["Problems", "7.2", "7.4", "7.8", "7.10", "nwifeinc", "scrap"])

# Find exact Ch7 Problems pages in CN PDF by searching "7.1 " or "7.2 " near Ch7
for p in range(180, len(cn_doc)):
    txt = cn_doc[p].get_text("text")
    if "7.2" in txt and "7.4" in txt:
        print(f"CN candidate exercises page: {p+1}")
for p in range(200, min(320, len(en_doc))):
    txt = en_doc[p].get_text("text")
    if "7.2" in txt and "7.4" in txt and "Problems" in txt:
        print(f"EN candidate exercises page: {p+1}")

# 2. Verify Stata datasets
wage1 = pd.read_stata(DATA_DIR / "WAGE1.DTA")
print_ols("Ex 7.1 wage1 level", ols(wage1, "wage", ["female", "educ", "exper", "tenure"]))
print_ols("Ex 7.1 wage1 simple", ols(wage1, "wage", ["female"]))
print_ols("Eq 7.6 wage1 log", ols(wage1, "lwage", ["female", "educ", "exper", "expersq", "tenure", "tenursq"]))

# Eq 7.11: marrmall, marrfem, singfem (single male base)
wage1["marrmal"] = ((wage1["married"] == 1) & (wage1["female"] == 0)).astype(float)
wage1["marrfem"] = ((wage1["married"] == 1) & (wage1["female"] == 1)).astype(float)
wage1["singfem"] = ((wage1["married"] == 0) & (wage1["female"] == 1)).astype(float)
wage1["singmal"] = ((wage1["married"] == 0) & (wage1["female"] == 0)).astype(float)
print_ols("Eq 7.11 base=singmal", ols(wage1, "lwage", ["marrmal", "marrfem", "singfem", "educ", "exper", "expersq", "tenure", "tenursq"]))
print_ols("Eq 7.11 base=marrfem", ols(wage1, "lwage", ["marrmal", "singmal", "singfem", "educ", "exper", "expersq", "tenure", "tenursq"]))

# Eq 7.14: female, married, female*married
wage1["fem_marr"] = wage1["female"] * wage1["married"]
print_ols("Eq 7.14 interaction", ols(wage1, "lwage", ["female", "married", "fem_marr", "educ", "exper", "expersq", "tenure", "tenursq"]))

# Eq 7.18: female*educ & centered
wage1["fem_educ"] = wage1["female"] * wage1["educ"]
wage1["fem_educ125"] = wage1["female"] * (wage1["educ"] - 12.5)
r718 = ols(wage1, "lwage", ["female", "educ", "fem_educ", "exper", "expersq", "tenure", "tenursq"])
print_ols("Eq 7.18 uncentered", r718)
r718c = ols(wage1, "lwage", ["female", "educ", "fem_educ125", "exper", "expersq", "tenure", "tenursq"])
print_ols("Eq 7.18 centered at 12.5", r718c)
print("  Eq 7.18 Cov(female, fem_educ):", r718["cov"][1, 3])
print("  Check joint F for female=0, fem_educ=0:")
r718_r = ols(wage1, "lwage", ["educ", "exper", "expersq", "tenure", "tenursq"])
f_718 = ((r718_r["ssr"] - r718["ssr"]) / 2) / (r718["ssr"] / r718["df"])
print(f"  F(2, {r718['df']}) = {f_718:.4f}, p = {f_dist.sf(f_718, 2, r718['df']):.4e}")

# Ex 7.2 GPA1
gpa1 = pd.read_stata(DATA_DIR / "GPA1.DTA")
print_ols("Ex 7.2 GPA1", ols(gpa1, "colGPA", ["PC", "hsGPA", "ACT"]))

# Ex 7.3 & Eq 7.33 JTRAIN
jtrain = pd.read_stata(DATA_DIR / "JTRAIN.DTA")
print("JTRAIN years:", sorted(jtrain["year"].unique()))
jt88 = jtrain[jtrain["year"] == 1988].copy()
print_ols("Ex 7.3 JTRAIN 1988 hrsemp", ols(jt88, "hrsemp", ["grant", "lsales", "lemploy"]))
print_ols("Eq 7.33 JTRAIN 1988 lscrap", ols(jt88, "lscrap", ["grant", "lsales", "lemploy"]))

# Dump IE6 Ch7 relevant pages (problems & examples)
for idx in range(215, 265):
    txt = en_doc[idx].get_text("text")
    if any(tag in txt for tag in ["7.18", "7.22", "7.29", "7.33", "Problems", "7.2 ", "7.4 ", "7.8 ", "7.10 "]):
        print(f"=== IE6 Page {idx+1} ===")
        print(txt)

# Eq 7.5 hprice1
hp1 = pd.read_stata(DATA_DIR / "hprice1.dta")
print_ols("Eq 7.5 hprice1", ols(hp1, "lprice", ["llotsize", "lsqrft", "bdrms", "colonial"]))

# Ex 7.7 beauty
beauty = pd.read_stata(DATA_DIR / "beauty.dta")
print_ols("Ex 7.7 beauty men", ols(beauty, "lwage", ["belavg", "abvavg", "educ", "exper", "expersq", "union", "goodhlth", "black", "married", "south", "bigcity", "smllcity", "service"], cond=(beauty["female"] == 0)))
print_ols("Ex 7.7 beauty women", ols(beauty, "lwage", ["belavg", "abvavg", "educ", "exper", "expersq", "union", "goodhlth", "black", "married", "south", "bigcity", "smllcity", "service"], cond=(beauty["female"] == 1)))

# Ex 7.8 LAWSCH85
law = pd.read_stata(DATA_DIR / "LAWSCH85.DTA")
law["r11_25"] = ((law["rank"] >= 11) & (law["rank"] <= 25)).astype(float)
law["r26_40"] = ((law["rank"] >= 26) & (law["rank"] <= 40)).astype(float)
law["r41_60"] = ((law["rank"] >= 41) & (law["rank"] <= 60)).astype(float)
law["r61_100"] = ((law["rank"] >= 61) & (law["rank"] <= 100)).astype(float)
print_ols("Ex 7.8 LAWSCH85", ols(law, "lsalary", ["top10", "r11_25", "r26_40", "r41_60", "r61_100", "LSAT", "GPA", "llibvol", "lcost"]))

# Eq 7.22 GPA3 (spring term: term == 2!)
gpa3 = pd.read_stata(DATA_DIR / "GPA3.DTA")
print("GPA3 columns:", list(gpa3.columns))
g3s = gpa3[gpa3["spring"] == 1].copy() if "spring" in gpa3.columns else gpa3[gpa3["term"] == 2].copy()
g3s["fem_sat"] = g3s["female"] * g3s["sat"]
g3s["fem_hsperc"] = g3s["female"] * g3s["hsperc"]
g3s["fem_tothrs"] = g3s["female"] * g3s["tothrs"]
r722_ur = ols(g3s, "cumgpa", ["female", "sat", "fem_sat", "hsperc", "fem_hsperc", "tothrs", "fem_tothrs"])
r722_r = ols(g3s, "cumgpa", ["sat", "hsperc", "tothrs"])
r722_m = ols(g3s, "cumgpa", ["sat", "hsperc", "tothrs"], cond=(g3s["female"] == 0))
r722_f = ols(g3s, "cumgpa", ["sat", "hsperc", "tothrs"], cond=(g3s["female"] == 1))
print_ols("Eq 7.22 GPA3 spring UR", r722_ur)
print_ols("Eq 7.19 GPA3 spring R", r722_r)
print_ols("GPA3 men only", r722_m)
print_ols("GPA3 women only", r722_f)
chow_f = ((r722_r["ssr"] - (r722_m["ssr"] + r722_f["ssr"])) / 4) / ((r722_m["ssr"] + r722_f["ssr"]) / (r722_m["n"] + r722_f["n"] - 8))
print(f"  GPA3 Chow F(4, {r722_ur['df']}) = {chow_f:.5f}, p = {f_dist.sf(chow_f, 4, r722_ur['df']):.4e}")
print(f"  SSR_r={r722_r['ssr']:.4f}, SSR_m={r722_m['ssr']:.4f}, SSR_f={r722_f['ssr']:.4f}, SSR_ur={r722_ur['ssr']:.4f}")

# Eq 7.29 MROZ
mroz = pd.read_stata(DATA_DIR / "MROZ.DTA")
print_ols("Eq 7.29 MROZ LPM", ols(mroz, "inlf", ["nwifeinc", "educ", "exper", "expersq", "age", "kidslt6", "kidsge6"]))
