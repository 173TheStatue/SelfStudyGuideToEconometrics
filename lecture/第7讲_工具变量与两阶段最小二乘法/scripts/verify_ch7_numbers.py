"""Verify all toy datasets, empirical ratios, 2SLS derivations, and exam problem numbers for Lecture 7 (IV & 2SLS)."""
import numpy as np


def verify_u1_u2_simple_iv():
    print("=== U1 & U2: 8-row Simple IV Dataset ===")
    # Design: z in {-1, +1}, v in {-1, +1} orthogonal to z, e in {-1, +1} orthogonal to (z, v)
    # Using standard Walsh/Hadamard orthogonal columns of length 8:
    z = np.array([-1, -1, -1, -1,  1,  1,  1,  1], dtype=float)
    v = np.array([-1, -1,  1,  1, -1, -1,  1,  1], dtype=float)
    e = np.array([-1,  1, -1,  1, -1,  1, -1,  1], dtype=float)

    # Check orthogonality
    assert np.dot(np.ones(8), z) == 0
    assert np.dot(np.ones(8), v) == 0
    assert np.dot(np.ones(8), e) == 0
    assert np.dot(z, v) == 0
    assert np.dot(z, e) == 0
    assert np.dot(v, e) == 0

    x = 12.0 + 2.0 * z + v
    u = 2.0 * v + e
    y = 20.0 + 3.0 * x + u  # true beta0 = 20, beta1 = 3

    print("i |  z |  v |  e |  x |  u |  y")
    for i in range(8):
        print(f"{i+1} | {z[i]:2.0f} | {v[i]:2.0f} | {e[i]:2.0f} | {x[i]:2.0f} | {u[i]:2.0f} | {y[i]:2.0f}")

    # Means
    x_bar, y_bar, z_bar = x.mean(), y.mean(), z.mean()
    dx = x - x_bar
    dy = y - y_bar
    dz = z - z_bar

    sst_x = np.dot(dx, dx)
    sst_y = np.dot(dy, dy)
    cov_zx = np.dot(dz, dx)
    cov_zy = np.dot(dz, dy)
    cov_xy = np.dot(dx, dy)

    beta1_iv = cov_zy / cov_zx
    beta0_iv = y_bar - beta1_iv * x_bar

    beta1_ols = cov_xy / sst_x
    beta0_ols = y_bar - beta1_ols * x_bar

    # First stage: x on (1, z)
    pi1 = cov_zx / np.dot(dz, dz)
    pi0 = x_bar - pi1 * z_bar
    x_hat = pi0 + pi1 * z
    sse_fs = np.dot(x_hat - x_bar, x_hat - x_bar)
    r2_xz = sse_fs / sst_x

    # IV residuals & R2
    u_hat_iv = y - (beta0_iv + beta1_iv * x)
    ssr_iv = np.dot(u_hat_iv, u_hat_iv)
    r2_iv = 1.0 - ssr_iv / sst_y

    # OLS residuals & R2
    u_hat_ols = y - (beta0_ols + beta1_ols * x)
    ssr_ols = np.dot(u_hat_ols, u_hat_ols)
    r2_ols = 1.0 - ssr_ols / sst_y

    # Standard errors (homoskedastic formulas with df = n - 2 = 6)
    sigma_hat_iv = np.sqrt(ssr_iv / 6.0)
    se_iv = sigma_hat_iv / np.sqrt(sst_x * r2_xz)

    sigma_hat_ols = np.sqrt(ssr_ols / 6.0)
    se_ols = sigma_hat_ols / np.sqrt(sst_x)
    # Also comparable SE if using true/IV sigma_hat for OLS precision comparison
    se_ols_at_iv_sigma = sigma_hat_iv / np.sqrt(sst_x)

    print(f"x_bar={x_bar}, y_bar={y_bar}, SST_x={sst_x}, SST_y={sst_y}")
    print(f"Cov_num(z,x)={cov_zx}, Cov_num(z,y)={cov_zy}, Cov_num(x,y)={cov_xy}")
    print(f"IV: beta0={beta0_iv}, beta1={beta1_iv}, SSR_IV={ssr_iv}, R2_IV={r2_iv:.6f}")
    print(f"OLS: beta0={beta0_ols:.6f}, beta1={beta1_ols:.6f} ({cov_xy}/{sst_x}), SSR_OLS={ssr_ols:.6f}, R2_OLS={r2_ols:.6f}")
    print(f"First stage: x_hat = {pi0} + {pi1}*z, R2_xz = {r2_xz:.6f} ({sse_fs}/{sst_x})")
    print(f"sigma_hat_IV = sqrt({ssr_iv}/6) = {sigma_hat_iv:.6f}, se_IV = {se_iv:.6f}")
    print(f"sigma_hat_OLS = sqrt({ssr_ols:.4f}/6) = {sigma_hat_ols:.6f}, se_OLS = {se_ols:.6f}")
    print(f"If comparing at same sigma_hat_IV: se_OLS_comp = {se_ols_at_iv_sigma:.6f}, ratio se_IV/se_OLS_comp = {1/np.sqrt(r2_xz):.6f}")

    # Negative R2 demonstration (strong endogeneity / negative R2 for IV)
    # Suppose y = 10 + 1*x + u where u = -3*v + e and x = 10 + 1*z + 2*v
    #Wait: let's check what gives clean R2_IV < 0!
    x_neg = 10.0 + 1.0 * z + 2.0 * v
    u_neg = -4.0 * v + e
    y_neg = 10.0 + 1.0 * x_neg + u_neg  # true beta1 = 1
    # Check: Cov_num(z, x_neg) = 8, Cov_num(z, y_neg) = 8 -> beta1_iv = 1, beta0_iv = 10
    # u_hat_iv = u_neg = -4*v + e -> SSR_IV = 16*8 + 8 = 136
    # y_neg - y_neg.mean() = (1*z + 2*v) - 4*v + e = z - 2*v + e -> SST_y = 8 + 32 + 8 = 48
    # R2_IV = 1 - 136/48 = -88/48 = -11/6 = -1.8333!
    beta1_neg_iv = np.dot(z, y_neg - y_neg.mean()) / np.dot(z, x_neg - x_neg.mean())
    beta1_neg_ols = np.dot(x_neg - x_neg.mean(), y_neg - y_neg.mean()) / np.dot(x_neg - x_neg.mean(), x_neg - x_neg.mean())
    ssr_neg_iv = np.sum((y_neg - 10.0 - beta1_neg_iv * x_neg) ** 2)
    sst_neg_y = np.sum((y_neg - y_neg.mean()) ** 2)
    r2_neg_iv = 1.0 - ssr_neg_iv / sst_neg_y
    print(f"\nNegative R2 demo: beta1_IV={beta1_neg_iv}, beta1_OLS={beta1_neg_ols:.4f}, SSR_IV={ssr_neg_iv}, SST_y={sst_neg_y}, R2_IV={r2_neg_iv:.4f}")

    # U5 Control Function / Hausman Test on U1 dataset
    from scipy.stats import t as t_dist
    v_hat = x - x_hat  # equals v!
    X_cf = np.column_stack([np.ones(8), x, v_hat])
    b_cf = np.linalg.lstsq(X_cf, y, rcond=None)[0]
    res_cf = y - X_cf @ b_cf
    ssr_cf = np.dot(res_cf, res_cf)
    df_cf = 8 - 3
    cov_cf = (ssr_cf / df_cf) * np.linalg.inv(X_cf.T @ X_cf)
    se_cf = np.sqrt(np.diag(cov_cf))
    t_vhat = b_cf[2] / se_cf[2]
    print(f"\nU5 Control function on U1 dataset: coef(1, x, v_hat)={b_cf}, se={se_cf}, t(v_hat)={t_vhat:.4f}, crit5%(df=5)={t_dist.ppf(0.975, 5):.4f}, p={2*t_dist.sf(abs(t_vhat), 5):.4f}, SSR_cf={ssr_cf}")


def verify_u3_supply_demand_and_card():
    print("\n=== U3: Supply-Demand Structural vs Reduced Form Demo ===")
    # Demand: q = 100 - 2*p + 1*I + eD
    # Supply: q = 10 + 4*p - 2*r + eS  (Wait: higher rainfall -> higher supply -> +2*r! Let's use +3*r)
    # Market clearing: 100 - 2p + I + eD = 10 + 4p + 3r + eS
    # 6p = 90 + I - 3r + (eD - eS) => p = 15 + (1/6)I - (1/2)r + (eD - eS)/6
    # q = 10 + 4(15 + I/6 - r/2 + (eD-eS)/6) + 3r + eS = 70 + (2/3)I + r + (4eD + 2eS)/6
    # Wait: let's verify with 8 orthogonal rows where I, r, eD, eS are orthogonal or clean!
    # Wait: for 4 variables (I, r, eD, eS) orthogonal to 1, we need n=8 or n=16, OR just use 8 rows where eD and eS are clean!
    # Let's test 8 rows with Walsh columns: c1 (I), c2 (r), c3 (eD), c4 = c1*c2*c3 (eS) -> ALL orthogonal to 1 and each other!
    I = np.array([-1, -1, -1, -1,  1,  1,  1,  1], dtype=float) * 6.0  # I in {-6, +6}
    r = np.array([-1, -1,  1,  1, -1, -1,  1,  1], dtype=float) * 2.0  # r in {-2, +2}
    eD = np.array([-1,  1, -1,  1, -1,  1, -1,  1], dtype=float) * 3.0 # eD in {-3, +3}
    eS = (I/6.0) * (r/2.0) * (eD/3.0) * 3.0                            # eS in {-3, +3}
    # Check orthogonality
    for name1, v1 in [("1", np.ones(8)), ("I", I), ("r", r), ("eD", eD), ("eS", eS)]:
        for name2, v2 in [("1", np.ones(8)), ("I", I), ("r", r), ("eD", eD), ("eS", eS)]:
            if name1 < name2:
                assert np.dot(v1, v2) == 0, f"{name1} not orth to {name2}"
    # Structural equations:
    # Demand: q = 100 - 2*p + 1*I + eD  (alpha1 = -2, beta1 = 1)
    # Supply: q = 10  + 4*p + 3*r + eS  (alpha2 = +4, beta2 = 3)
    p = (100.0 - 10.0) / 6.0 + (1.0 / 6.0) * I - (3.0 / 6.0) * r + (eD - eS) / 6.0
    q_d = 100.0 - 2.0 * p + 1.0 * I + eD
    q_s = 10.0 + 4.0 * p + 3.0 * r + eS
    assert np.allclose(q_d, q_s)
    q = q_d
    # Naive OLS of q on (1, p, I) -> biased for demand!
    X_dem = np.column_stack([np.ones(8), p, I])
    b_dem_ols = np.linalg.lstsq(X_dem, q, rcond=None)[0]
    # IV for demand using r as instrument for p (controlling I):
    Z_dem = np.column_stack([np.ones(8), r, I])
    p_hat_dem = Z_dem @ np.linalg.lstsq(Z_dem, p, rcond=None)[0]
    b_dem_iv = np.linalg.lstsq(np.column_stack([np.ones(8), p_hat_dem, I]), q, rcond=None)[0]
    # Naive OLS of q on (1, p) -> hybrid!
    b_naive_qp = np.linalg.lstsq(np.column_stack([np.ones(8), p]), q, rcond=None)[0]
    print("p:", p)
    print("q:", q)
    print("Naive OLS q ~ 1 + p:", b_naive_qp)
    print("OLS Demand q ~ 1 + p + I:", b_dem_ols)
    print("IV Demand (IV=r) q ~ 1 + p + I:", b_dem_iv)

    print("\n=== U3: Card (1995) Ratios ===")
    print(f"0.32 * 12 months = {0.32 * 12:.2f}")
    print(f"t_nearc4_first_stage = {0.32 / 0.088:.4f}")
    print(f"0.132 / 0.075 = {0.132 / 0.075:.4f}")
    print(f"0.055 / 0.003 = {0.055 / 0.003:.4f}")
    print(f"OLS t_educ = {0.075 / 0.003:.4f}, IV t_educ = {0.132 / 0.055:.4f}")


def verify_u4_2sls_blueprint():
    print("\n=== U4: Blueprint 8-row 2SLS Dataset ===")
    w = np.array([-1, -1, -1, -1,  1,  1,  1,  1], dtype=float)
    a = np.array([-1, -1,  1,  1, -1, -1,  1,  1], dtype=float)
    b = np.array([-1,  1, -1,  1, -1,  1, -1,  1], dtype=float)
    v = a * b
    e = w * a
    u = 2.0 * v + e
    d = 10.0 + w + 2.0 * a + b + v
    y = 5.0 + 3.0 * d + 2.0 * w + u

    # Check orthogonality
    cols = {"1": np.ones(8), "w": w, "a": a, "b": b, "v": v, "e": e}
    names = list(cols.keys())
    for i in range(len(names)):
        for j in range(i + 1, len(names)):
            assert np.dot(cols[names[i]], cols[names[j]]) == 0, f"Not orthogonal: {names[i]}, {names[j]}"

    # First stage: d on (1, w, a, b)
    Z = np.column_stack([np.ones(8), w, a, b])
    pi_hat = np.linalg.lstsq(Z, d, rcond=None)[0]
    d_hat = Z @ pi_hat
    assert np.allclose(d - d_hat, v)
    print("First stage pi_hat (1, w, a, b):", pi_hat)
    print("d:", d)
    print("d_hat:", d_hat)
    print("y:", y)

    # Partialled-out g and h
    g = d_hat - (10.0 + w)
    assert np.allclose(g, 2.0 * a + b)
    h = y - (35.0 + 5.0 * w)
    assert np.allclose(h, 3.0 * g + 5.0 * v + e)
    print("<g, g>:", np.dot(g, g), "<g, h>:", np.dot(g, h), "beta1_2sls:", np.dot(g, h) / np.dot(g, g))

    # Manual second stage: y on (1, d_hat, w)
    X_hat = np.column_stack([np.ones(8), d_hat, w])
    beta_2sls = np.linalg.lstsq(X_hat, y, rcond=None)[0]
    print("beta_2sls (1, d, w):", beta_2sls)

    # Actual X
    X = np.column_stack([np.ones(8), d, w])
    # Residuals
    u_struct = y - X @ beta_2sls
    e_manual = y - X_hat @ beta_2sls
    ssr_struct = np.dot(u_struct, u_struct)
    ssr_manual = np.dot(e_manual, e_manual)
    df = 8 - 3
    sigma2_struct = ssr_struct / df
    sigma2_manual = ssr_manual / df
    # (X_hat' X_hat)^-1 diagonal for d
    xtx_inv_d = np.linalg.inv(X_hat.T @ X_hat)[1, 1]
    assert np.isclose(xtx_inv_d, 1.0 / 40.0)
    se_2sls = np.sqrt(sigma2_struct * xtx_inv_d)
    se_manual = np.sqrt(sigma2_manual * xtx_inv_d)
    print("u_struct:", u_struct, "SSR_struct:", ssr_struct, "sigma2_struct:", sigma2_struct, "se_2sls:", f"{se_2sls:.6f}")
    print("e_manual:", e_manual, "SSR_manual:", ssr_manual, "sigma2_manual:", sigma2_manual, "se_manual:", f"{se_manual:.6f}")

    # OLS with actual d
    beta_ols = np.linalg.lstsq(X, y, rcond=None)[0]
    print("beta_ols (1, d, w):", beta_ols, "exact beta1_ols = 10/3 =", 10.0 / 3.0)

    # Single-instrument checks: a only, b only
    for name, iv_col in [("a_only", a), ("b_only", b)]:
        Z_sub = np.column_stack([np.ones(8), w, iv_col])
        d_sub = Z_sub @ np.linalg.lstsq(Z_sub, d, rcond=None)[0]
        g_sub = d_sub - (10.0 + w)
        X_sub = np.column_stack([np.ones(8), d_sub, w])
        b_sub = np.linalg.lstsq(X_sub, y, rcond=None)[0]
        se_sub = np.sqrt(sigma2_struct / np.dot(g_sub, g_sub))
        print(f"IV {name}: <g,g>={np.dot(g_sub, g_sub)}, beta_hat={b_sub}, se_2sls={se_sub:.6f}")

    # Sensitivity experiments
    print("\n--- Sensitivity Experiments ---")
    for c in [1.0, 0.5, 0.0]:
        d_c = 10.0 + w + c * (2.0 * a + b) + v
        y_c = 5.0 + 3.0 * d_c + 2.0 * w + u
        pi_c = np.linalg.lstsq(Z, d_c, rcond=None)[0]
        d_hat_c = Z @ pi_c
        g_c = d_hat_c - (10.0 + w)
        gg = np.dot(g_c, g_c)
        if gg > 1e-10:
            X_hat_c = np.column_stack([np.ones(8), d_hat_c, w])
            b_c = np.linalg.lstsq(X_hat_c, y_c, rcond=None)[0]
            X_c = np.column_stack([np.ones(8), d_c, w])
            ssr_c = np.sum((y_c - X_c @ b_c) ** 2)
            se_c = np.sqrt((ssr_c / 5.0) / gg)
            print(f"c={c}: <g,g>={gg}, beta1={b_c[1]:.4f}, SSR_struct={ssr_c}, se={se_c:.6f}")
        else:
            print(f"c={c}: <g,g>={gg} -> 无法识别")

    # Exogeneity violation: + 2a in y
    y_viol = y + 2.0 * a
    b_viol = np.linalg.lstsq(X_hat, y_viol, rcond=None)[0]
    print(f"Exogeneity violation (+2a in y): beta_2sls(1,d,w) = {b_viol}")
    # Check b only under +2a violation
    Z_b = np.column_stack([np.ones(8), w, b])
    d_b = Z_b @ np.linalg.lstsq(Z_b, d, rcond=None)[0]
    X_b = np.column_stack([np.ones(8), d_b, w])
    b_only_viol = np.linalg.lstsq(X_b, y_viol, rcond=None)[0]
    print(f"Under +2a violation, b_only 2SLS: {b_only_viol}")

    # Control Function / Hausman test on U4 dataset (y on 1, d, w, v_hat)
    from scipy.stats import t as t_dist
    X_cf4 = np.column_stack([np.ones(8), d, w, v])
    b_cf4 = np.linalg.lstsq(X_cf4, y, rcond=None)[0]
    res_cf4 = y - X_cf4 @ b_cf4
    ssr_cf4 = np.dot(res_cf4, res_cf4)
    df_cf4 = 8 - 4
    cov_cf4 = (ssr_cf4 / df_cf4) * np.linalg.inv(X_cf4.T @ X_cf4)
    se_cf4 = np.sqrt(np.diag(cov_cf4))
    t_cf4 = b_cf4[3] / se_cf4[3]
    print(f"U4 Control Function: coef(1, d, w, v_hat)={b_cf4}, se={se_cf4}, t(v_hat)={t_cf4:.4f}, crit5%(df=4)={t_dist.ppf(0.975, 4):.4f}, p={2*t_dist.sf(abs(t_cf4), 4):.4f}, SSR_cf={ssr_cf4}")


def verify_practice_problems():
    print("\n=== Practice Exam Problems Verification ===")
    from scipy.stats import t as t_dist, f as f_dist
    # Problem 1: Simple IV numerical calculation from sample moments (n = 400)
    n = 400
    b1_iv = 600.0 / 200.0
    r2_xz = (200.0 ** 2 / 100.0) / 1600.0
    sigma_hat = np.sqrt(3582.0 / 398.0)
    se_iv = sigma_hat / np.sqrt(1600.0 * r2_xz)
    print(f"P1: beta1_IV={b1_iv}, R2_xz={r2_xz}, sigma_hat={sigma_hat}, se_IV={se_iv}, 95%CI=({b1_iv - 1.96*se_iv:.4f}, {b1_iv + 1.96*se_iv:.4f})")

    # Problem 2: Asymptotic bias comparison (OLS vs IV)
    print(f"P2: OLS bias = {0.30 * 2.0:.2f}, IV bias = {(0.05 / 0.10) * 2.0:.2f}")

    # Problem 3: Supply & Demand Reduced Form & Identification
    # Qd = 80 - 3p + 2I + eD; Qs = 20 + 2p + 5r + eS
    # 5p = 60 + 2I - 5r + (eD - eS) => p = 12 + 0.4 I - 1.0 r + (eD - eS)/5
    # Q = 20 + 2(12 + 0.4 I - r + (eD - eS)/5) + 5r + eS = 44 + 0.8 I + 3.0 r + (2eD + 3eS)/5
    # Check: demand elasticity / slope ratio: dQ/dr / dp/dr = 3.0 / (-1.0) = -3.0 = alpha1!
    # Check: supply slope ratio: dQ/dI / dp/dI = 0.8 / 0.4 = +2.0 = alpha2!
    print(f"P3: Demand slope via r = {3.0 / (-1.0)}, Supply slope via I = {0.8 / 0.4}")

    # Problem 4: 2SLS manual vs true SE & Rank condition
    # Determinant of [[2, 4], [1, 2]] and [[2, 0], [1, 1]]
    det1 = np.linalg.det(np.array([[2.0, 4.0], [1.0, 2.0]]))
    det2 = np.linalg.det(np.array([[2.0, 0.0], [1.0, 1.0]]))
    print(f"P4: det1={det1:.1f}, det2={det2:.1f}")

    # Problem 5: Measurement error attenuation bias & repeated measure IV
    print(f"P5: Attenuation factor = {9/12:.2f}, plim OLS = {2.0 * 9/12:.2f}")

    # Problem 6: Control function endogeneity test (n = 500, two endogenous variables -> F test)
    # Suppose n=500, structural has 2 endogenous + 3 exogenous + intercept (k_struct=5 -> df_ur = 500 - 6 - 2 = 492)
    # Actually let's do 1 endogenous first (t-test) AND 2 endogenous (F-test):
    # Single endogenous: n=305, y = b0 + b1 y2 + b2 x1 + b3 x2 + u; add v2_hat -> k=4+1=5? Wait: y2, x1, x2, v2_hat -> 4 regressors + intercept = 5 coefs, df = 305 - 5 = 300!
    # Suppose coef(v2_hat) = -0.084, se = 0.028 => t = -3.00, two-sided p = 0.0029!
    t_p6 = -0.084 / 0.028
    print(f"P6: t(v2_hat)={t_p6:.2f}, df=300, two-tail p={2*t_dist.sf(abs(t_p6), 300):.5f}, crit5%={t_dist.ppf(0.975, 300):.4f}")


if __name__ == "__main__":
    verify_u1_u2_simple_iv()
    verify_u3_supply_demand_and_card()
    verify_u4_2sls_blueprint()
    verify_practice_problems()
