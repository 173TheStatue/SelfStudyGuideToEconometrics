"""Verify all numerical calculations, critical values, and p-values for Chapter 4 lecture notes."""
import numpy as np
from scipy.stats import t as t_dist, f as f_dist, norm

print("=== 1. Example 2: math10 (n=408, k=3, df=404) ===")
df2 = 408 - 3 - 1
t_enroll = -0.00020 / 0.00022
t_totcomp = 0.00046 / 0.00010
t_staff = 0.048 / 0.040
print(f"df={df2}")
print(f"t_enroll = {t_enroll:.4f}, left-tail p = {t_dist.cdf(t_enroll, df2):.4f}")
print(f"5% left crit (t_404 vs normal): {t_dist.ppf(0.05, df2):.4f} vs {norm.ppf(0.05):.4f}")
print(f"15% left crit (t_404 vs normal): {t_dist.ppf(0.15, df2):.4f} vs {norm.ppf(0.15):.4f}")
print(f"t_totcomp = {t_totcomp:.4f}, two-tail p = {2*t_dist.sf(abs(t_totcomp), df2):.4e}")
print(f"t_staff = {t_staff:.4f}, right-tail p = {t_dist.sf(t_staff, df2):.4f}")
print(f"10% right crit (t_404 vs normal): {t_dist.ppf(0.90, df2):.4f} vs {norm.ppf(0.90):.4f}")

print("\n=== 2. Example 3: colGPA (n=141, k=3, df=137) ===")
df3 = 141 - 3 - 1
t_hsGPA = 0.412 / 0.094
t_ACT = 0.015 / 0.011
t_skipped = -0.083 / 0.026
print(f"df={df3}, 5% two-sided crit (t_137 vs normal): {t_dist.ppf(0.975, df3):.4f} vs {norm.ppf(0.975):.4f}")
print(f"1% two-sided crit (t_137 vs normal): {t_dist.ppf(0.995, df3):.4f} vs {norm.ppf(0.995):.4f}")
print(f"t_hsGPA = {t_hsGPA:.4f}, two-tail p = {2*t_dist.sf(abs(t_hsGPA), df3):.6f}")
print(f"t_ACT = {t_ACT:.4f}, two-tail p = {2*t_dist.sf(abs(t_ACT), df3):.4f}")
print(f"t_skipped = {t_skipped:.4f}, two-tail p = {2*t_dist.sf(abs(t_skipped), df3):.5f}")

print("\n=== 3. Example 4: campus crime (n=97, k=1, df=95) ===")
df4 = 97 - 1 - 1
t_crime = (1.27 - 1) / 0.11
print(f"df={df4}, 5% right crit: {t_dist.ppf(0.95, df4):.4f}")
print(f"t_crime = {t_crime:.4f}, right-tail p = {t_dist.sf(t_crime, df4):.5f}")

print("\n=== 4. p-value textbook example (df=40, t=1.85) ===")
print(f"5% two-sided crit (df=40): {t_dist.ppf(0.975, 40):.4f}")
print(f"P(T_40 > 1.85) = {t_dist.sf(1.85, 40):.6f}, two-tail = {2*t_dist.sf(1.85, 40):.6f}")

print("\n=== 5. Example 5: prate / totemp (n=1534, k=3, df=1530) ===")
df5 = 1534 - 3 - 1
t_totemp = -0.00013 / 0.00004
print(f"df={df5}, t_totemp = {t_totemp:.4f}, two-tail p = {2*t_dist.sf(abs(t_totemp), df5):.5f}")

print("\n=== 6. Example 6: R&D CI (n=32, k=2, df=29) ===")
df6 = 32 - 2 - 1
c6 = t_dist.ppf(0.975, df6)
ci_low = 1.084 - c6 * 0.060
ci_high = 1.084 + c6 * 0.060
print(f"df={df6}, c_97.5 = {c6:.4f}, 95% CI = ({ci_low:.4f}, {ci_high:.4f})")

print("\n=== 7. Example 7: jc vs univ (n=6763, k=3, df=6759) ===")
df7 = 6763 - 3 - 1
t_theta = -0.0102 / 0.0069
p_left = t_dist.cdf(t_theta, df7)
c_norm_975 = norm.ppf(0.975)
print(f"df={df7}, t_theta = {t_theta:.4f}, left-tail p = {p_left:.5f}")
print(f"implied s12 from reported se: {(0.0068**2 + 0.0023**2 - 0.0069**2)/2:.8f}")
print(f"95% CI half-width = {1.96 * 0.0069:.5f}, CI = ({-0.0102 - 1.96*0.0069:.5f}, {-0.0102 + 1.96*0.0069:.5f})")

print("\n=== 8. Baseball F-test (n=353, k=5, q=3, df_ur=347) ===")
ssr_r, ssr_ur = 198.311, 183.186
r2_r, r2_ur = 0.5971, 0.6278
q, df_ur = 3, 347
f_ssr = ((ssr_r - ssr_ur) / q) / (ssr_ur / df_ur)
f_r2 = ((r2_ur - r2_r) / q) / ((1 - r2_ur) / df_ur)
crit_5, crit_1 = f_dist.isf([0.05, 0.01], q, df_ur)
crit_5_inf, crit_1_inf = f_dist.isf([0.05, 0.01], q, 1000000)
p_f = f_dist.sf(f_ssr, q, df_ur)
print(f"F (SSR) = {f_ssr:.5f}, F (R2 rounded) = {f_r2:.5f}")
print(f"F_{q},{df_ur} crits (5%, 1%) = ({crit_5:.4f}, {crit_1:.4f}); df_ur->inf crits = ({crit_5_inf:.4f}, {crit_1_inf:.4f})")
print(f"F right-tail p = {p_f:.4e}")
print(f"Individual t-stats: bavg={0.00098/0.0011:.4f}, hrunsyr={0.0144/0.0161:.4f}, rbisyr={0.0108/0.0072:.4f}")
print(f"Two-sided t_347 5% crit = {t_dist.ppf(0.975, df_ur):.4f}")
print(f"Overall F (unrestricted): {((r2_ur)/5)/((1-r2_ur)/df_ur):.4f}")

print("\n=== 9. Figure 4.7 check (F_3,60) ===")
print(f"F_3,60 5% crit = {f_dist.isf(0.05, 3, 60):.4f}")

print("\n=== 10. Table 4.1 Salary-Benefits (n=408) ===")
f_drop_grad = ((0.361 - 0.353) / 2) / ((1 - 0.361) / (408 - 5 - 1))
print(f"Col(2) vs Col(3) F(2,402) for droprate=gradrate=0: {f_drop_grad:.4f}, p = {f_dist.sf(f_drop_grad, 2, 402):.4f}")
print(f"5% crit F(2,402): {f_dist.isf(0.05, 2, 402):.4f}")

print("\n=== 11. Blueprint X1 Counterexample ===")
b_hat = np.array([1.5, -1.5])
for rho in [0.0, 0.9]:
    V = np.array([[1.0, rho], [rho, 1.0]])
    w_stat = b_hat @ np.linalg.inv(V) @ b_hat
    f_val = w_stat / 2.0
    print(f"rho={rho}: b' V^-1 b = {w_stat:.4f}, F = {f_val:.4f}, p(F_2,347) = {f_dist.sf(f_val, 2, 347):.4e}")
print(f"F_2,347 5% crit = {f_dist.isf(0.05, 2, 347):.4f}")

print("\n=== 12. General constraint self-test (n=45, k=4, q=4, SSR_ur=80, SSR_r=104) ===")
f_gen = ((104 - 80) / 4) / (80 / 40)
print(f"F = {f_gen:.4f}, F_4,40 5% crit = {f_dist.isf(0.05, 4, 40):.4f}, p = {f_dist.sf(f_gen, 4, 40):.4f}")

print("\n=== 13. Ch3 6-store dataset extension check ===")
x1 = np.array([-1, -3, 1, -1, 3, 1], dtype=float)
x2 = np.array([-2, -1, 0, 0, 1, 2], dtype=float)
y = np.array([21, 11, 10, 6, 11, 1], dtype=float)
X = np.column_stack((np.ones(6), x1, x2))
beta_hat = np.linalg.lstsq(X, y, rcond=None)[0]
u_hat = y - X @ beta_hat
ssr = u_hat @ u_hat
sigma2_hat = ssr / (6 - 3)
V_hat = sigma2_hat * np.linalg.inv(X.T @ X)
se_hat = np.sqrt(np.diag(V_hat))
print("beta_hat:", beta_hat)
print("SSR:", ssr, "sigma2_hat:", sigma2_hat)
print("V_hat:\n", V_hat)
print("se_hat:", se_hat)
# Test H0: beta1 = 0, H0: beta1 + beta2 = 0, H0: beta1 = beta2 = 0
c_vec = np.array([0, 1, 1])
diff_est = c_vec @ beta_hat
se_diff = np.sqrt(c_vec @ V_hat @ c_vec)
print(f"beta1 + beta2 = {diff_est:.4f}, se = {se_diff:.4f}, t = {diff_est/se_diff:.4f}")
# Joint F for beta1 = beta2 = 0 (restricted model: y = b0 + u -> SSR_r = SST = 220)
sst = np.sum((y - y.mean())**2)
f_6store = ((sst - ssr) / 2) / (ssr / 3)
print(f"SST = {sst}, Overall F(2,3) = {f_6store:.4f}, 5% crit F(2,3) = {f_dist.isf(0.05, 2, 3):.4f}, p = {f_dist.sf(f_6store, 2, 3):.4f}")
print(f"t_3 5% two-sided crit = {t_dist.ppf(0.975, 3):.4f}, 95% CI for beta1: ({beta_hat[1]-t_dist.ppf(0.975,3)*se_hat[1]:.4f}, {beta_hat[1]+t_dist.ppf(0.975,3)*se_hat[1]:.4f})")

print("\n=== 14. 6-store p-values & reparameterization ===")
print(f"6-store t(beta1=0) = {2/se_hat[1]:.4f}, two-tail p = {2*t_dist.sf(2/se_hat[1], 3):.4f}")
print(f"6-store t(beta1+beta2=0) = {diff_est/se_diff:.4f}, two-tail p = {2*t_dist.sf(abs(diff_est/se_diff), 3):.4f}")
# Reparameterize: theta = beta1 + beta2 => beta1 = theta - beta2 => y = b0 + theta*x1 + beta2*(x2 - x1) + u
X_reparam = np.column_stack((np.ones(6), x1, x2 - x1))
b_rep = np.linalg.lstsq(X_reparam, y, rcond=None)[0]
ssr_rep = np.sum((y - X_reparam @ b_rep)**2)
V_rep = (ssr_rep / 3) * np.linalg.inv(X_reparam.T @ X_reparam)
print("Reparam beta:", b_rep, "se(theta):", np.sqrt(V_rep[1, 1]))

print("\n=== 15. Table 4.1 (n=408) b/s = -1 test ===")
# Col (3): b/s = -0.589 (se = 0.165), k=5, df=402
df_t41 = 408 - 5 - 1
t_bs_0 = -0.589 / 0.165
t_bs_neg1 = (-0.589 - (-1.0)) / 0.165
c_t41 = t_dist.ppf(0.975, df_t41)
print(f"df={df_t41}, crit_5%={c_t41:.4f}")
print(f"H0: b/s = 0 -> t={t_bs_0:.4f}, two-tail p={2*t_dist.sf(abs(t_bs_0), df_t41):.5f}")
print(f"H0: b/s = -1 -> t={t_bs_neg1:.4f}, two-tail p={2*t_dist.sf(abs(t_bs_neg1), df_t41):.4f}")
print(f"95% CI for b/s (Col 3): ({-0.589 - c_t41*0.165:.4f}, {-0.589 + c_t41*0.165:.4f})")

print("\n=== 16. Practice Exam Problem: Cobb-Douglas CRS (n=100, k=2, df=97) ===")
# Teaching problem: log(Q) = b0 + b1*log(K) + b2*log(L) + u
# Suppose b1_hat = 0.38 (se=0.07), b2_hat = 0.70 (se=0.08), Cov(b1,b2) = -0.0040
# Check theta = b1 + b2 - 1
se_sum = np.sqrt(0.07**2 + 0.08**2 + 2*(-0.0040))
t_crs = (0.38 + 0.70 - 1.0) / se_sum
df_crs = 100 - 2 - 1
print(f"se(b1+b2) = {se_sum:.5f}, t_crs = {t_crs:.4f}, two-tail p = {2*t_dist.sf(abs(t_crs), df_crs):.4f}, 5% crit = {t_dist.ppf(0.975, df_crs):.4f}")

print("\n=== 17. One-sided p-value opposite-direction trap ===")
# Suppose H0: beta=0, H1: beta > 0, df=60, t_obs = -2.40
p_right_neg = t_dist.sf(-2.40, 60)
p_two_neg = 2 * t_dist.sf(2.40, 60)
print(f"t_obs = -2.40, df=60: two-sided p = {p_two_neg:.4f}, WRONG half = {p_two_neg/2:.4f}, TRUE right-tail p = {p_right_neg:.4f}")

print("\n=== 18. Part 3 Audit checks ===")
print(f"math10 overall F(3,404) = {(0.0541/3)/((1-0.0541)/404):.4f}, p = {f_dist.sf((0.0541/3)/((1-0.0541)/404), 3, 404):.6f}")
print(f"Table 4.1 Col(1) vs (2) F(2,404) = {((0.353-0.040)/2)/((1-0.353)/404):.4f}")
print(f"Exam 1.4: at df=60, t=-2.18 -> two-tail p = {2*t_dist.sf(2.18, 60):.4f}")
print(f"Exam 2: t_40 95% right crit = {t_dist.ppf(0.95, 40):.4f}, 97.5% = {t_dist.ppf(0.975, 40):.4f}")
print(f"Exam 4: F_2,120 5% crit = {f_dist.isf(0.05, 2, 120):.4f}, 1% crit = {f_dist.isf(0.01, 2, 120):.4f}")
print(f"Exam 5: F_3,45 5% crit = {f_dist.isf(0.05, 3, 45):.4f}, p(F=4.0) = {f_dist.sf(4.0, 3, 45):.4f}")
print(f"Exam 6.1: Col(1) overall F = {(0.040/1)/((1-0.040)/406):.4f}, (-0.825/0.200)^2 = {(-0.825/0.200)**2:.4f}")
print(f"Exam 6.2: gradrate t = {-0.00097/0.00066:.4f}, left p(df=402) = {t_dist.cdf(-0.00097/0.00066, 402):.4f}")
print(f"Exam 6.2: t_402 10% left crit = {t_dist.ppf(0.10, 402):.4f}, 5% left crit = {t_dist.ppf(0.05, 402):.4f}")
print(f"Exam 6.3: Col(1) vs (3) F(4,402) = {((0.361-0.040)/4)/((1-0.361)/402):.4f}")
