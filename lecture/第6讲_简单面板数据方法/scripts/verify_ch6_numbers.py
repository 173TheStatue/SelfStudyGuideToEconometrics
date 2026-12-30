"""Comprehensive numerical verification for Lecture 6 (Simple Panel Data Methods)."""
import math
import os
from pathlib import Path
import numpy as np
import pandas as pd
from scipy.stats import t as t_dist, f as f_dist

# Stata 数据集不在仓库内，默认取仓库上一级目录，可用环境变量 ECON_DATA_DIR 覆盖
DATA_DIR = str(Path(os.environ.get("ECON_DATA_DIR") or
                    Path(__file__).resolve().parents[4]) / "Data Sets- STATA")


def section(title: str):
    print(f"\n{'='*72}\n{title}\n{'='*72}")


def run_ols(X: np.ndarray, y: np.ndarray):
    n, p = X.shape
    df = n - p
    beta = np.linalg.lstsq(X, y, rcond=None)[0]
    resid = y - X @ beta
    ssr = float(resid @ resid)
    sst = float(np.sum((y - y.mean()) ** 2))
    r2 = 1.0 - ssr / sst if sst > 0 else float("nan")
    sigma2 = ssr / df
    cov = sigma2 * np.linalg.inv(X.T @ X)
    se = np.sqrt(np.diag(cov))
    return dict(n=n, p=p, df=df, beta=beta, resid=resid, ssr=ssr, sst=sst,
                r2=r2, sigma2=sigma2, cov=cov, se=se, t=beta / se)


# ---------------------------------------------------------------------
section("1. U1 Mini 8-Person Pooled Cross-Section & Chow Test")
# Orthogonal noise [-1, +1, +1, -1] at educ=[10, 12, 14, 16]?
# Wait: sum(x_i - 13) * e_i = (-3)(-1) + (-1)(+1) + (1)(+1) + (3)(-1) = 3 - 1 + 1 - 3 = 0!
# Exact integer OLS estimates!
# Year 1 (d2=0): true y = -2 + 2*educ -> [18, 22, 26, 30] + [-1, 1, 1, -1] = [17, 23, 27, 29]
# Year 2 (d2=1): true y = -4 + 3*educ -> [26, 32, 38, 44] + [-1, 1, 1, -1] = [25, 33, 39, 43]
# Wait: Year 2 intercept -4, slope 3 -> d2 coeff = -2, d2*educ coeff = +1!
# Or Year 2 true y = 4 + 3*educ -> [34, 40, 46, 52] + [-1, 1, 1, -1] = [33, 41, 47, 51] -> d2 coeff = +6, d2*educ = +1.
d2_u1 = np.array([0, 0, 0, 0, 1, 1, 1, 1], dtype=float)
educ_u1 = np.array([10, 12, 14, 16, 10, 12, 14, 16], dtype=float)
y_u1 = np.array([17, 23, 27, 29, 33, 41, 47, 51], dtype=float)

r_y1 = run_ols(np.column_stack([np.ones(4), educ_u1[:4]]), y_u1[:4])
r_y2 = run_ols(np.column_stack([np.ones(4), educ_u1[4:]]), y_u1[4:])
ssr_ur = r_y1["ssr"] + r_y2["ssr"]

r_pool = run_ols(np.column_stack([np.ones(8), educ_u1]), y_u1)
r_int = run_ols(np.column_stack([np.ones(8), d2_u1, educ_u1]), y_u1)
r_full = run_ols(np.column_stack([np.ones(8), d2_u1, educ_u1, d2_u1 * educ_u1]), y_u1)

F_chow_full = ((r_pool["ssr"] - ssr_ur) / 2) / (ssr_ur / (8 - 2 * 2))
F_chow_slope = ((r_int["ssr"] - ssr_ur) / 1) / (ssr_ur / (8 - 2 * 2))
print("Y1 beta:", np.round(r_y1["beta"], 4), "SSR1:", r_y1["ssr"])
print("Y2 beta:", np.round(r_y2["beta"], 4), "SSR2:", r_y2["ssr"])
print("Full interaction beta (const, d2, educ, d2*educ):", np.round(r_full["beta"], 4), "SSR_ur:", r_full["ssr"])
print("  Interaction se:", np.round(r_full["se"], 4), "t:", np.round(r_full["t"], 4))
print(f"Pool SSR={r_pool['ssr']:.2f}, Int-only SSR={r_int['ssr']:.2f}, SSR_ur={ssr_ur:.2f}")
print(f"Full Chow F(2,4) = {F_chow_full:.4f}, p = {f_dist.sf(F_chow_full, 2, 4):.6f}")
print(f"Slope-only Chow F(1,4) = {F_chow_slope:.4f}, t^2(d2*educ) = {r_full['t'][3]**2:.4f}, p = {f_dist.sf(F_chow_slope, 1, 4):.6f}")

# ---------------------------------------------------------------------
section("2. Example 13.1 (FERTIL1.DTA) & Example 13.2 (CPS78_85.DTA)")
f1 = pd.read_stata(f"{DATA_DIR}/FERTIL1.DTA")
cols_f1 = ["educ", "age", "agesq", "black", "east", "northcen", "west",
           "farm", "othrural", "town", "smcity",
           "y74", "y76", "y78", "y80", "y82", "y84"]
X_f1 = np.column_stack([np.ones(len(f1))] + [f1[c].to_numpy(float) for c in cols_f1])
y_f1 = f1["kids"].to_numpy(float)
res_f1 = run_ols(X_f1, y_f1)
cols_f1_noy = ["educ", "age", "agesq", "black", "east", "northcen", "west",
               "farm", "othrural", "town", "smcity"]
res_f1_noy = run_ols(np.column_stack([np.ones(len(f1))] + [f1[c].to_numpy(float) for c in cols_f1_noy]), y_f1)
F_f1_yr = ((res_f1_noy["ssr"] - res_f1["ssr"]) / 6) / (res_f1["ssr"] / res_f1["df"])
print(f"FERTIL1 n={res_f1['n']}, R2={res_f1['r2']:.4f}, R2_noyr={res_f1_noy['r2']:.4f}, F_yr(6,{res_f1['df']})={F_f1_yr:.2f}")

c78 = pd.read_stata(f"{DATA_DIR}/CPS78_85.DTA")
c78["y85educ"] = c78["y85"] * c78["educ"]
c78["y85fem"] = c78["y85"] * c78["female"]
cols_c = ["y85", "educ", "y85educ", "exper", "expersq", "union", "female", "y85fem"]
X_c = np.column_stack([np.ones(len(c78))] + [c78[c].to_numpy(float) for c in cols_c])
y_c = c78["lwage"].to_numpy(float)
res_c = run_ols(X_c, y_c)
print(f"CPS78_85 n={res_c['n']}, R2={res_c['r2']:.4f}")
for name, b, se, tv in zip(["const"] + cols_c, res_c["beta"], res_c["se"], res_c["t"]):
    print(f"  {name:10s}: {b:8.4f} ({se:.4f}) t={tv:.2f}")

# ---------------------------------------------------------------------
section("3. U2 DID Mini 4-City Verification")
cities = [("A", 1, 90, 111), ("B", 1, 110, 125), ("C", 0, 70, 75), ("D", 0, 90, 97)]
rows = [(c, g, p, y) for c, g, b, a in cities for p, y in enumerate((b, a))]
X_did = np.array([[1, p, g, p * g] for _, g, p, _ in rows], dtype=float)
y_did = np.array([y for _, _, _, y in rows], dtype=float)
res_did = run_ols(X_did, y_did)
print("DID levels coef (const, d2, dT, d2*dT):", res_did["beta"])
X_did_fd = np.array([[1, g] for _, g, _, _ in cities], dtype=float)
y_did_fd = np.array([a - b for _, _, b, a in cities], dtype=float)
res_did_fd = run_ols(X_did_fd, y_did_fd)
print("DID FD coef (const, dprog):", res_did_fd["beta"])

# ---------------------------------------------------------------------
section("4. U3 Crime Example (CRIME2.DTA) & Mini 4-City Heterogeneity Bias")
cr2 = pd.read_stata(f"{DATA_DIR}/CRIME2.DTA")
cr87 = cr2[cr2["year"] == 87]
res_cr87 = run_ols(np.column_stack([np.ones(len(cr87)), cr87["unem"].to_numpy(float)]),
                   cr87["crmrte"].to_numpy(float))
print(f"CRIME2 1987 only: n={res_cr87['n']}, R2={res_cr87['r2']:.4f}, beta={np.round(res_cr87['beta'], 3)}, se={np.round(res_cr87['se'], 3)}")

res_crpool = run_ols(np.column_stack([np.ones(len(cr2)), cr2["d87"].to_numpy(float), cr2["unem"].to_numpy(float)]),
                     cr2["crmrte"].to_numpy(float))
print(f"CRIME2 pooled 82+87: n={res_crpool['n']}, R2={res_crpool['r2']:.4f}, beta={np.round(res_crpool['beta'], 3)}, se={np.round(res_crpool['se'], 3)}")

cr_fd = cr2.dropna(subset=["ccrmrte", "cunem"])
res_crfd = run_ols(np.column_stack([np.ones(len(cr_fd)), cr_fd["cunem"].to_numpy(float)]),
                   cr_fd["ccrmrte"].to_numpy(float))
print(f"CRIME2 FD: n={res_crfd['n']}, R2={res_crfd['r2']:.4f}, beta={np.round(res_crfd['beta'], 3)}, se={np.round(res_crfd['se'], 3)}, t={np.round(res_crfd['t'], 3)}")

# Mini 4-city panel showing sign reversal from heterogeneity bias a_i
x_m = np.array([2, 4, 4, 5, 6, 8, 8, 9], dtype=float)
d2_m = np.array([0, 1, 0, 1, 0, 1, 0, 1], dtype=float)
y_m = np.array([66, 74, 52, 57, 38, 46, 24, 29], dtype=float)
res_mpool = run_ols(np.column_stack([np.ones(8), d2_m, x_m]), y_m)
dx_m = np.array([2, 1, 2, 1], dtype=float)
dy_m = np.array([8, 5, 8, 5], dtype=float)
res_mfd = run_ols(np.column_stack([np.ones(4), dx_m]), dy_m)
print("\nMini 4-city Heterogeneity Bias:")
print("  Pooled OLS (const, d2, x):", np.round(res_mpool["beta"], 4), "R2:", round(res_mpool["r2"], 4))
print("  First Diff (const, dx):   ", np.round(res_mfd["beta"], 4), "R2:", round(res_mfd["r2"], 4))

# ---------------------------------------------------------------------
section("5. U2/U3 Policy Example: JTRAIN.DTA (Michigan Job Training)")
jt = pd.read_stata(f"{DATA_DIR}/JTRAIN.DTA")
jt8788 = jt[jt["year"].isin([1987, 1988])].sort_values(["fcode", "year"]).copy()
# Pivot to pair 1987 and 1988 scrap
p_scrap = jt8788.pivot(index="fcode", columns="year", values="scrap").dropna()
p_grant = jt8788.pivot(index="fcode", columns="year", values="grant").loc[p_scrap.index]
cscrap = (p_scrap[1988] - p_scrap[1987]).to_numpy(float)
cgrant = (p_grant[1988] - p_grant[1987]).to_numpy(float)
res_jt_lvl = run_ols(np.column_stack([np.ones(len(cscrap)), cgrant]), cscrap)
print(f"JTRAIN FD level: n={len(cscrap)}, beta={np.round(res_jt_lvl['beta'], 3)}, se={np.round(res_jt_lvl['se'], 3)}, R2={res_jt_lvl['r2']:.4f}")

jt88_l = jt[jt["year"] == 1988].dropna(subset=["clscrap", "cgrant"])
res_jt_log = run_ols(np.column_stack([np.ones(len(jt88_l)), jt88_l["cgrant"].to_numpy(float)]),
                     jt88_l["clscrap"].to_numpy(float))
print(f"JTRAIN FD log: n={len(jt88_l)}, beta={np.round(res_jt_log['beta'], 3)}, se={np.round(res_jt_log['se'], 3)}, t={np.round(res_jt_log['t'], 3)}, R2={res_jt_log['r2']:.4f}")
print(f"  Exact pct effect = {100 * math.expm1(res_jt_log['beta'][1]):.1f}%")

firms54 = set(jt88_l["fcode"])
jt_p54 = jt8788[jt8788["fcode"].isin(firms54)].dropna(subset=["lscrap", "grant"]).copy()
jt_p54["y88"] = (jt_p54["year"] == 1988).astype(float)
res_jt_pool = run_ols(np.column_stack([np.ones(len(jt_p54)), jt_p54["y88"].to_numpy(float), jt_p54["grant"].to_numpy(float)]),
                      jt_p54["lscrap"].to_numpy(float))
print(f"JTRAIN Pooled OLS log(scrap) on same 54 firms (n={len(jt_p54)}): beta={np.round(res_jt_pool['beta'], 3)}, se={np.round(res_jt_pool['se'], 3)}")

# ---------------------------------------------------------------------
section("6. U4 Multi-Period (T=3) & U5 FE vs FD Verification")
N, T = 4, 3
a_i = np.array([10.0, 20.0, 5.0, 15.0])
x_it = np.array([[1, 3, 2], [2, 2, 5], [4, 6, 7], [3, 5, 4]], dtype=float)
u_it = np.array([[0.5, -0.5, 0.2], [-0.4, 0.6, -0.3], [0.2, 0.1, -0.4], [-0.3, -0.2, 0.5]], dtype=float)
d2_mat = np.tile([0.0, 1.0, 0.0], (N, 1))
d3_mat = np.tile([0.0, 0.0, 1.0], (N, 1))
y_it = 10.0 + 2.0 * d2_mat + 5.0 * d3_mat + 3.0 * x_it + a_i[:, None] + u_it

dy = np.diff(y_it, axis=1).ravel()
dx = np.diff(x_it, axis=1).ravel()
dd2 = np.diff(d2_mat, axis=1).ravel()
dd3 = np.diff(d3_mat, axis=1).ravel()
d3_fd = np.tile([0.0, 1.0], N)

res_fd_noint = run_ols(np.column_stack([dd2, dd3, dx]), dy)
res_fd_int = run_ols(np.column_stack([np.ones(N * 2), d3_fd, dx]), dy)
print("T=3 FD (no intercept: dd2, dd3, dx):", np.round(res_fd_noint["beta"], 4), "SSR:", round(res_fd_noint["ssr"], 4))
print("T=3 FD (intercept+d3: const, d3, dx):", np.round(res_fd_int["beta"], 4), "SSR:", round(res_fd_int["ssr"], 4))
print("  Check alpha_0=delta_2, alpha_3=delta_3 - 2*delta_2:",
      round(res_fd_noint["beta"][0], 4), round(res_fd_noint["beta"][1] - 2 * res_fd_noint["beta"][0], 4))

y_dm = (y_it - y_it.mean(axis=1, keepdims=True)).ravel()
x_dm = (x_it - x_it.mean(axis=1, keepdims=True)).ravel()
d2_dm = (d2_mat - d2_mat.mean(axis=1, keepdims=True)).ravel()
d3_dm = (d3_mat - d3_mat.mean(axis=1, keepdims=True)).ravel()
res_fe3 = run_ols(np.column_stack([d2_dm, d3_dm, x_dm]), y_dm)
print("T=3 FE (d2, d3, x):", np.round(res_fe3["beta"], 4), "SSR:", round(res_fe3["ssr"], 4))

# T=2 equivalence check using 4-city heterogeneity bias example
y_m2 = y_m.reshape(4, 2)
x_m2 = x_m.reshape(4, 2)
d2_m2 = d2_m.reshape(4, 2)
y_m2_dm = (y_m2 - y_m2.mean(axis=1, keepdims=True)).ravel()
x_m2_dm = (x_m2 - x_m2.mean(axis=1, keepdims=True)).ravel()
d2_m2_dm = (d2_m2 - d2_m2.mean(axis=1, keepdims=True)).ravel()
res_fe2 = run_ols(np.column_stack([d2_m2_dm, x_m2_dm]), y_m2_dm)
print("T=2 FE (d2, x):", np.round(res_fe2["beta"], 4), "vs T=2 FD:", np.round(res_mfd["beta"], 4))

# ---------------------------------------------------------------------
section("7. Homework C13.3 (KIELMC.DTA) & C13.4 (INJURY.DTA)")
km = pd.read_stata(f"{DATA_DIR}/KIELMC.DTA")
km["y81ldist"] = km["y81"] * km["ldist"]
res_c3_2 = run_ols(np.column_stack([np.ones(len(km)), km["y81"], km["ldist"], km["y81ldist"]]),
                   km["lprice"].to_numpy(float))
print(f"C13.3 (ii) n={res_c3_2['n']}, R2={res_c3_2['r2']:.4f}")
for n, b, se in zip(["const", "y81", "ldist", "y81*ldist"], res_c3_2["beta"], res_c3_2["se"]):
    print(f"  {n:10s}: {b:8.4f} ({se:.4f})")

cols_c3_3 = ["y81", "ldist", "y81ldist", "age", "agesq", "rooms", "baths", "lintst", "lland", "larea"]
res_c3_3 = run_ols(np.column_stack([np.ones(len(km))] + [km[c].to_numpy(float) for c in cols_c3_3]),
                   km["lprice"].to_numpy(float))
print(f"C13.3 (iii) n={res_c3_3['n']}, R2={res_c3_3['r2']:.4f}")
for n, b, se in zip(["const"] + cols_c3_3, res_c3_3["beta"], res_c3_3["se"]):
    print(f"  {n:10s}: {b:8.4f} ({se:.4f})")

inj = pd.read_stata(f"{DATA_DIR}/INJURY.DTA")
ky = inj[inj["ky"] == 1].copy()
res_ky_base = run_ols(np.column_stack([np.ones(len(ky)), ky["afchnge"], ky["highearn"], ky["afhigh"]]),
                      ky["ldurat"].to_numpy(float))
print(f"\nINJURY KY base: n={res_ky_base['n']}, R2={res_ky_base['r2']:.4f}")
for n, b, se in zip(["const", "afchnge", "highearn", "afhigh"], res_ky_base["beta"], res_ky_base["se"]):
    print(f"  {n:10s}: {b:8.4f} ({se:.4f})")

# C13.4 (i): KY with male, married, indust dummies, injtype dummies
ind_dum = pd.get_dummies(ky["indust"], prefix="ind", drop_first=True, dtype=float)
inj_dum = pd.get_dummies(ky["injtype"], prefix="inj", drop_first=True, dtype=float)
ky_full = pd.concat([ky[["ldurat", "afchnge", "highearn", "afhigh", "male", "married"]], ind_dum, inj_dum], axis=1).dropna()
X_ky_f = np.column_stack([np.ones(len(ky_full))] + [ky_full[c].to_numpy(float) for c in ky_full.columns if c != "ldurat"])
res_ky_full = run_ols(X_ky_f, ky_full["ldurat"].to_numpy(float))
print(f"C13.4 (i) KY full controls: n={res_ky_full['n']}, R2={res_ky_full['r2']:.4f}")
for n, b, se in zip(["const"] + [c for c in ky_full.columns if c != "ldurat"], res_ky_full["beta"], res_ky_full["se"]):
    if n in ["const", "afchnge", "highearn", "afhigh", "male", "married"]:
        print(f"  {n:10s}: {b:8.4f} ({se:.4f})")

mi = inj[inj["mi"] == 1].copy()
res_mi = run_ols(np.column_stack([np.ones(len(mi)), mi["afchnge"], mi["highearn"], mi["afhigh"]]),
                 mi["ldurat"].to_numpy(float))
print(f"C13.4 (iii) MI base: n={res_mi['n']}, R2={res_mi['r2']:.4f}")
for n, b, se in zip(["const", "afchnge", "highearn", "afhigh"], res_mi["beta"], res_mi["se"]):
    print(f"  {n:10s}: {b:8.4f} ({se:.4f})")
