"""Comprehensive numerical verification for Chapter 5 (Dummy Variables) lecture notes."""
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
    print(f"\n{'='*70}\n{title}\n{'='*70}")

def run_ols(X: np.ndarray, y: np.ndarray):
    n, p = X.shape
    df = n - p
    beta = np.linalg.lstsq(X, y, rcond=None)[0]
    resid = y - X @ beta
    ssr = float(resid @ resid)
    sst = float(np.sum((y - y.mean()) ** 2))
    sst0 = float(np.sum(y ** 2))
    r2 = 1.0 - ssr / sst
    r2_0 = 1.0 - ssr / sst0
    sigma2 = ssr / df
    cov = sigma2 * np.linalg.inv(X.T @ X)
    se = np.sqrt(np.diag(cov))
    return dict(n=n, p=p, df=df, beta=beta, resid=resid, ssr=ssr, sst=sst, sst0=sst0,
                r2=r2, r2_0=r2_0, sigma2=sigma2, cov=cov, se=se, t=beta/se)

# ---------------------------------------------------------------------
section("1. U1 Mini 8-Person Wage Example (Mental-math friendly)")
# 4 men (d=0), 4 women (d=1); educ in {12, 16}
d_u1 = np.array([0, 0, 0, 0, 1, 1, 1, 1], dtype=float)
e_u1 = np.array([12, 12, 16, 16, 12, 12, 16, 16], dtype=float)
y_u1 = np.array([29, 31, 37, 39, 25, 27, 33, 35], dtype=float)
X_u1 = np.column_stack([np.ones(8), d_u1, e_u1])
res_u1 = run_ols(X_u1, y_u1)
print("U1 beta (const, female, educ):", res_u1["beta"])
print("U1 se:", res_u1["se"], "t:", res_u1["t"])
print(f"U1 SSR={res_u1['ssr']:.4f}, SST={res_u1['sst']:.4f}, SST0={res_u1['sst0']:.4f}")
print(f"U1 centered R2={res_u1['r2']:.6f}, uncentered R0^2={res_u1['r2_0']:.6f}")
# No-intercept encoding: male, female, educ
male_u1 = 1.0 - d_u1
X_u1_noint = np.column_stack([male_u1, d_u1, e_u1])
res_u1_noint = run_ols(X_u1_noint, y_u1)
print("U1 no-intercept beta (male, female, educ):", res_u1_noint["beta"])
print(f"U1 no-intercept uncentered R0^2={res_u1_noint['r2_0']:.6f}")

# ---------------------------------------------------------------------
section("2. U2 Exact Percentage Conversions & Direction Flip")
for label, d in [("housing Eq 7.5 colonial", 0.054),
                 ("wage Eq 7.6 female", -0.297),
                 ("wage Eq 7.6 reverse (male vs female)", 0.297),
                 ("lawsch Eq 7.13 top10", 0.700),
                 ("lawsch Eq 7.13 r61_100", 0.132),
                 ("comp Eq 7.15 compwork", 0.177),
                 ("comp Eq 7.15 comphome", 0.070),
                 ("comp Eq 7.15 both", 0.264),
                 ("beauty Ex 7.7 men belavg", -0.164)]:
    pct = 100.0 * math.expm1(d)
    print(f"  {label:38s}: delta={d:+.3f} -> exp(d)-1 = {pct:+.2f}%")

# ---------------------------------------------------------------------
section("3. U3 Multi-Category (Ex 7.6 Base Swap, Ex 7.7, Ex 7.8)")
# Ex 7.6: df = 526 - 8 - 1 = 517
df_711 = 517
t_singfem_round = 0.088 / 0.052
p_singfem_round = 2 * t_dist.sf(abs(t_singfem_round), df_711)
print(f"Eq 7.11 base=marrfem (df={df_711}):")
print(f"  t_crit(10%, 5%) = ({t_dist.ppf(0.95, df_711):.4f}, {t_dist.ppf(0.975, df_711):.4f})")
print(f"  rounded 0.088/0.052 = {t_singfem_round:.4f}, two-sided p = {p_singfem_round:.4f}")
# Uncentered R2 when dropping intercept in WAGE1
w1 = pd.read_stata(f"{DATA_DIR}/WAGE1.DTA")
w1["marrmal"] = ((w1["married"] == 1) & (w1["female"] == 0)).astype(float)
w1["singmal"] = ((w1["married"] == 0) & (w1["female"] == 0)).astype(float)
w1["marrfem"] = ((w1["married"] == 1) & (w1["female"] == 1)).astype(float)
w1["singfem"] = ((w1["married"] == 0) & (w1["female"] == 1)).astype(float)
X_711_no = np.column_stack([w1[c].to_numpy(float) for c in
                            ["marrmal", "singmal", "marrfem", "singfem", "educ", "exper", "expersq", "tenure", "tenursq"]])
res_711_no = run_ols(X_711_no, w1["lwage"].to_numpy(float))
print(f"  WAGE1 no-intercept centered R2 = {res_711_no['r2']:.4f}, uncentered R0^2 = {res_711_no['r2_0']:.4f}")

# Ex 7.7 beauty
print(f"Ex 7.7 women belavg: -0.124/0.066 = {-0.124/0.066:.4f}, df~395 two-tail p={2*t_dist.sf(abs(-0.124/0.066), 395):.4f}")
print(f"Ex 7.7 men belavg:   -0.164/0.046 = {-0.164/0.046:.4f}")

# ---------------------------------------------------------------------
section("4. U4 Blueprint Verification (Eq 7.18, F2 Synthetic 8-row, Eq 7.14)")
# Table values for a=5, s=2
C_val = 0.029*5 - 0.00058*25 + 0.032*2 - 0.00059*4
print(f"C(5,2) = {C_val:.5f}")
for e in [0.0, 10.0, 12.5, 15.0]:
    m0 = 0.389 + 0.082 * e + C_val
    m1 = m0 - 0.227 - 0.0056 * e
    diff = m1 - m0
    rel = 100.0 * math.expm1(diff)
    print(f"  e={e:4.1f}: m0={m0:.5f}, m1={m1:.5f}, diff={diff:.5f}, rel={rel:.2f}%")

# F2 8-row synthetic data
rows_f2 = []
for d in [0.0, 1.0]:
    for e in [10.0, 15.0]:
        base_m = 0.389 - 0.227*d + 0.082*e - 0.0056*d*e + C_val
        for err in [-0.04, 0.04]:
            rows_f2.append((d, e, base_m + err))
df_f2 = pd.DataFrame(rows_f2, columns=["d", "e", "y"])
X_f2_orig = np.column_stack([np.ones(8), df_f2["d"], df_f2["e"], df_f2["d"] * df_f2["e"]])
X_f2_cent = np.column_stack([np.ones(8), df_f2["d"], df_f2["e"], df_f2["d"] * (df_f2["e"] - 12.5)])
r_f2_orig = run_ols(X_f2_orig, df_f2["y"].to_numpy())
r_f2_cent = run_ols(X_f2_cent, df_f2["y"].to_numpy())
print("F2 Orig beta:", np.round(r_f2_orig["beta"], 6), "se:", np.round(r_f2_orig["se"], 6), "SSR:", round(r_f2_orig["ssr"], 6))
print("F2 Cent beta:", np.round(r_f2_cent["beta"], 6), "se:", np.round(r_f2_cent["se"], 6), "SSR:", round(r_f2_cent["ssr"], 6))
c_125 = np.array([0.0, 1.0, 0.0, 12.5])
se_lin_125 = float(np.sqrt(c_125 @ r_f2_orig["cov"] @ c_125))
pred_diff = float(np.max(np.abs(X_f2_orig @ r_f2_orig["beta"] - X_f2_cent @ r_f2_cent["beta"])))
print(f"F2 linear-comb SE at 12.5 = {se_lin_125:.12f}, diff from centered SE = {abs(se_lin_125 - r_f2_cent['se'][1]):.3e}")
print(f"F2 max prediction diff = {pred_diff:.3e}")

# ---------------------------------------------------------------------
section("5. U5 GPA3 & Chow Test Verification")
r2_ur, r2_r, n_g, k_g, q_g = 0.406, 0.352, 366, 7, 4
df_ur_g = n_g - k_g - 1
f_from_r2 = ((r2_ur - r2_r) / q_g) / ((1.0 - r2_ur) / df_ur_g)
print(f"GPA3 R2-based F(4, {df_ur_g}) = {f_from_r2:.5f}, p = {f_dist.sf(f_from_r2, q_g, df_ur_g):.4e}")
wrong_f = ((r2_ur - r2_r) / q_g) / ((1.0 - r2_ur) / 366)
print(f"GPA3 slide typo F(4, 366) = {wrong_f:.4f}")
diff_at_1100 = -0.353 + 0.00075 * 1100 - 0.00055 * 10 - 0.00012 * 50
print(f"GPA3 diff at (1100, 10, 50) = {diff_at_1100:+.4f}")

# ---------------------------------------------------------------------
section("6. U6 LPM MROZ Verification")
# Fig 7.3 intercept with textbook values
fig73_int = 0.586 - 0.0034*50 + 0.039*5 - 0.00060*25 - 0.016*30 - 0.262*1 + 0.013*0
print(f"Fig 7.3 intercept at educ=0: {fig73_int:.4f}, zero-crossing educ = {-fig73_int / 0.038:.4f}, at educ=17 = {fig73_int + 0.038*17:.4f}")
mroz = pd.read_stata(f"{DATA_DIR}/MROZ.DTA")
X_mroz = np.column_stack([np.ones(len(mroz))] + [mroz[c].to_numpy(float) for c in
         ["nwifeinc", "educ", "exper", "expersq", "age", "kidslt6", "kidsge6"]])
r_mroz = run_ols(X_mroz, mroz["inlf"].to_numpy(float))
fitted_mroz = X_mroz @ r_mroz["beta"]
print(f"MROZ out-of-bounds: <0 count = {np.sum(fitted_mroz < 0)}, >1 count = {np.sum(fitted_mroz > 1)}")
pred_class = (fitted_mroz >= 0.5).astype(float)
pcp = np.mean(pred_class == mroz["inlf"].to_numpy(float)) * 100
print(f"MROZ percent correctly predicted = {pcp:.2f}%")

# ---------------------------------------------------------------------
section("7. Textbook Homework Exercises 7.2, 7.4, 7.8, 7.10")
# 7.2 BWGHT
print("--- Prob 7.2 ---")
print(f"  10 cigs: -0.0044 * 10 = {-0.0044*10:.4f} (-4.4%, exact {100*math.expm1(-0.044):.2f}%)")
print(f"  white: +0.055 (+5.5%, exact {100*math.expm1(0.055):.2f}%), t = 0.055/0.013 = {0.055/0.013:.4f}, df=1382, p={2*t_dist.sf(0.055/0.013, 1382):.4e}")
print(f"  motheduc: -0.0030, t = -0.0030/0.0030 = {-0.0030/0.0030:.4f}")
# 7.4 CEOSAL1
print("--- Prob 7.4 ---")
df_74 = 209 - 5 - 1
t_util = -0.283 / 0.099
p_util = 2 * t_dist.sf(abs(t_util), df_74)
crit_1_74 = t_dist.ppf(0.995, df_74)
exact_util = 100 * math.expm1(-0.283)
approx_cons_fin = 0.181 - 0.158
exact_cons_fin = 100 * math.expm1(approx_cons_fin)
print(f"  df={df_74}, t_util={t_util:.4f}, p={p_util:.4f}, 1% two-tail crit={crit_1_74:.4f}")
print(f"  exact utility diff = {exact_util:.2f}% (vs approx -28.3%)")
print(f"  consprod vs finance: approx = {100*approx_cons_fin:.2f}%, exact = {exact_cons_fin:.2f}%")
# 7.8 Marijuana: df calculation in part (iv)
print("--- Prob 7.8 ---")
print("  Suppose controls include educ, exper, female (3 controls) + 3 drug dummies + intercept -> q=3, k=6, df=n-7")
# 7.10 Voucher: variance improvement
print("--- Prob 7.10 ---")
print("  Randomized voucher -> unbiased in simple OLS; adding background controls shrinks error variance sigma^2 unless collinear/small sample df loss")

# ---------------------------------------------------------------------
section("8. Section 8.2 Exam Practice Problems (5 Custom Problems)")
# Custom Problem 1: Dummy trap & no-intercept R2 (already verified in Sec 1 & 3)
# Custom Problem 2: Ordinal credit ratings CR (0..4) + F-test for linearity
# Suppose n=105, restricted linear CR model R^2_r = 0.52, unrestricted 4-dummy model R^2_ur = 0.60, 5 extra controls + const
# Wait: unrestricted has 1 + 4 + 5 = 10 params => df_ur = 105 - 10 = 95. q = 3.
f_p2 = ((0.60 - 0.52) / 3) / ((1 - 0.60) / 95)
print(f"Exam Prob 2 (Ordinal CR F-test): F(3, 95) = {f_p2:.4f}, 5% crit = {f_dist.isf(0.05, 3, 95):.4f}, p = {f_dist.sf(f_p2, 3, 95):.4f}")

# Custom Problem 3: Interaction intersection z* & centering (Prob 7.9 style + covariance SE)
# Suppose y_hat = 1.80 - 0.36 d + 0.08 z + 0.03 d*z, n=204 (df=200)
# Intersection: z* = 0.36 / 0.03 = 12
# At z=15: diff = -0.36 + 0.03*15 = +0.09
# Suppose Var(d0)=0.04, Var(d1)=0.0004, Cov(d0,d1)=-0.0038 => at z=10:
# diff(10) = -0.36 + 0.30 = -0.06
# Var(d0 + 10 d1) = 0.04 + 100*0.0004 + 2*10*(-0.0038) = 0.04 + 0.04 - 0.076 = 0.004 => se = sqrt(0.004) = 0.063245
var_at_10 = 0.04 + (10**2)*0.0004 + 2*10*(-0.0038)
se_at_10 = math.sqrt(var_at_10)
t_at_10 = (-0.36 + 0.03*10) / se_at_10
print(f"Exam Prob 3: z*=12, diff(10)=-0.06, Var={var_at_10:.4f}, se={se_at_10:.4f}, t={t_at_10:.4f}")

# Custom Problem 4: Chow Test hand calculation
# Suppose n=128, k=3 (so k+1=4 params per group), SSR_P = 320, SSR_1 = 140, SSR_2 = 120
# df_ur = 128 - 2*4 = 120, q = 4
ssr_p, ssr_1, ssr_2, n_p4, k_p4 = 320.0, 140.0, 120.0, 128, 3
f_chow4 = ((ssr_p - (ssr_1 + ssr_2)) / (k_p4 + 1)) / ((ssr_1 + ssr_2) / (n_p4 - 2*(k_p4 + 1)))
print(f"Exam Prob 4 (Chow): F(4, 120) = {f_chow4:.4f}, 1% crit = {f_dist.isf(0.01, 4, 120):.4f}, 5% crit = {f_dist.isf(0.05, 4, 120):.4f}, p = {f_dist.sf(f_chow4, 4, 120):.6e}")
# Also suppose allowing intercept shift gives SSR_P_int = 272 -> test k=3 slope equality:
f_slope4 = ((272.0 - 260.0) / 3) / (260.0 / 120)
print(f"Exam Prob 4 (Slopes only): F(3, 120) = {f_slope4:.4f}, 5% crit = {f_dist.isf(0.05, 3, 120):.4f}, p = {f_dist.sf(f_slope4, 3, 120):.4f}")

# Custom Problem 5: LPM + heteroskedasticity + self-selection
# Suppose admit_hat = 0.25 + 0.05*(gpa - 2.0) - 0.18*needaid + 0.12*legacy
# Check gpa=3.5, needaid=1, legacy=0: 0.25 + 0.05*1.5 - 0.18 = 0.145 => Var = 0.145*(1-0.145) = 0.123975
# Check gpa=4.0, needaid=0, legacy=1: 0.25 + 0.10 + 0.12 = 0.47 => Var = 0.47*0.53 = 0.2491
# Check gpa=1.0, needaid=1, legacy=0: 0.25 - 0.05 - 0.18 = 0.02
# Check gpa=0.5, needaid=1, legacy=0: 0.25 - 0.075 - 0.18 = -0.005 (out of bounds!)
print(f"Exam Prob 5 (LPM): p1=0.145 -> Var={0.145*0.855:.6f}; p2=0.47 -> Var={0.47*0.53:.6f}; out-of-bounds p=-0.005")
