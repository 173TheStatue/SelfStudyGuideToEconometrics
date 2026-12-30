"""Verify all numerical examples, Basque/California summary checks, and exam solutions for Lecture 9 (SCM)."""
import numpy as np
from scipy.optimize import minimize


def solve_scm_inner_qp(x1: np.ndarray, X0: np.ndarray, v: np.ndarray) -> np.ndarray:
    """Solve min_w (x1 - X0 w)' V (x1 - X0 w) s.t. w >= 0, sum(w) = 1 numerically."""
    J = X0.shape[1]
    V = np.diag(v)

    def obj(w):
        diff = x1 - X0 @ w
        return float(diff.T @ V @ diff)

    cons = ({"type": "eq", "fun": lambda w: np.sum(w) - 1.0},)
    bounds = [(0.0, 1.0) for _ in range(J)]
    w0 = np.ones(J) / J
    res = minimize(obj, w0, method="SLSQP", bounds=bounds, constraints=cons, options={"ftol": 1e-12})
    assert res.success, f"Optimization failed: {res.message}"
    return res.x


def verify_u2_blueprint_example():
    print("=== U2 Blueprint Teaching Example (A, B, C) ===")
    x1 = np.array([1.0, 1.0])
    X0 = np.array([[0.0, 4.0], [4.0, 0.0]])
    y1 = np.array([9.5, 11.5, 13.5, 13.5, 14.5])
    Y0 = np.array([[8.0, 12.0], [10.0, 14.0], [12.0, 16.0], [14.0, 18.0], [16.0, 20.0]])
    T0 = 3

    z1 = y1[:T0]
    Z0 = Y0[:T0]

    for v_val in (0.0, 0.25, 0.50, 0.75, 1.0):
        w_analytic = np.array([0.25 + 0.5 * v_val, 0.75 - 0.5 * v_val])
        w_num = solve_scm_inner_qp(x1, X0, np.array([v_val, 1.0 - v_val]))
        assert np.allclose(w_analytic, w_num, atol=1e-6), f"Mismatch at v={v_val}: {w_analytic} vs {w_num}"
        syn_feat = X0 @ w_analytic
        feat_loss = float((x1 - syn_feat).T @ np.diag([v_val, 1.0 - v_val]) @ (x1 - syn_feat))
        pre_syn = Z0 @ w_analytic
        pre_mspe = float(np.mean((z1 - pre_syn) ** 2))
        print(
            f"v={v_val:4.2f} | w_B={w_analytic[0]:5.3f}, w_C={w_analytic[1]:5.3f} | "
            f"feat=({syn_feat[0]:4.2f}, {syn_feat[1]:4.2f}) | feat_loss={feat_loss:5.3f} | "
            f"pre_syn={pre_syn.tolist()} | pre_mspe={pre_mspe:6.4f}"
        )

    w_star = np.array([0.625, 0.375])
    syn_all = Y0 @ w_star
    gaps = y1 - syn_all
    assert np.allclose(syn_all, [9.5, 11.5, 13.5, 15.5, 17.5])
    assert np.allclose(gaps, [0.0, 0.0, 0.0, -2.0, -3.0])
    pct_t5 = (gaps[4] / syn_all[4]) * 100.0
    print(f"Optimal syn_all={syn_all.tolist()}, gaps={gaps.tolist()}, t=5 pct={pct_t5:.2f}%")

    # Spillover check: B at t=4 jumps 14 -> 16
    Y0_spill = Y0.copy()
    Y0_spill[3, 0] = 16.0
    syn_spill = Y0_spill @ w_star
    gaps_spill = y1 - syn_spill
    assert np.allclose(syn_spill[3], 16.75)
    assert np.allclose(gaps_spill[3], -3.25)
    assert np.isclose(gaps_spill[3] - gaps[3], -1.25)
    print(f"Spillover t=4: syn={syn_spill[3]:.2f}, gap={gaps_spill[3]:.2f}, bias={gaps_spill[3]-gaps[3]:.2f}")

    # Drop B check: only C
    mspe_c_only = float(np.mean((z1 - Z0[:, 1]) ** 2))
    assert np.isclose(mspe_c_only, 6.25)
    print(f"Drop B (C only) pre_mspe={mspe_c_only:.2f}")


def verify_case_studies():
    print("\n=== Case Studies (Basque & California) Arithmetic Checks ===")
    basque_weights = 0.8508 + 0.1492
    assert np.isclose(basque_weights, 1.0)
    basque_gdp_diff = 5285.46 - 5270.80
    print(f"Basque weights sum = {basque_weights:.4f}, Table 3 pre-GDP diff = {basque_gdp_diff:.2f}")

    ca_weights = [0.164, 0.069, 0.199, 0.234, 0.334]
    assert np.isclose(sum(ca_weights), 1.0)
    print(f"California 5 positive weights sum = {sum(ca_weights):.3f}")
    p_value_rank1_of_20 = 1.0 / 20.0
    assert np.isclose(p_value_rank1_of_20, 0.05)
    print(f"Placebo rank 1/20 = {p_value_rank1_of_20:.4f}")


def verify_exam_questions():
    print("\n=== Exam Questions Verification ===")
    # Q1: Convex hull check (2 donors + 1 treated)
    # Treated = (3, 3), Donor1 = (1, 5), Donor2 = (5, 3) -> wait: segment is (1+4(1-w), 5-2(1-w))?
    # Let's make Q1 super crisp: D1=(0, 6), D2=(6, 0), T=(2, 2). Can T be reached? No, 2+2=4 != 6.
    # What if negative weights were allowed? Say w*0 + (1-w)*6 = 2 => w=2/3 gives (2, 4) still on line!
    # Wait: for 2 donors in 2D, unconstrained affine sum=1 STILL stays on the infinite line!
    # Only if sum(w) != 1 (unconstrained linear combination) can 2 vectors span all of R^2!
    # Let's verify: D1=(0, 6) and D2=(6, 0) are linearly independent, so unconstrained w1*D1 + w2*D2 = (2, 2):
    X0_q1 = np.array([[0.0, 6.0], [6.0, 0.0]])
    x1_q1 = np.array([2.0, 2.0])
    w_uncon = np.linalg.solve(X0_q1, x1_q1)
    assert np.allclose(w_uncon, [1/3, 1/3])  # sum = 2/3 != 1!
    # Or with 3 donors D1=(0,6), D2=(6,0), D3=(4,4): convex hull is triangle, if T=(1, 1) outside triangle:
    # sum=1 affine weights can reach (1,1) with a negative weight! Let's check:
    X0_q1_3 = np.array([[0.0, 6.0, 4.0], [6.0, 0.0, 4.0], [1.0, 1.0, 1.0]])
    rhs_q1_3 = np.array([1.0, 1.0, 1.0])
    w_affine_3 = np.linalg.solve(X0_q1_3, rhs_q1_3)
    # 4*w3 + 6*w2 = 1; 4*w3 + 6*w1 = 1; w1+w2+w3=1 => w1=w2; 2w1+w3=1 => w3=1-2w1
    # 4(1-2w1) + 6w1 = 1 => 4 - 2w1 = 1 => w1 = 1.5, w2 = 1.5, w3 = -2.0!!
    assert np.allclose(w_affine_3, [1.5, 1.5, -2.0])
    print(f"Q1 3-donor affine match for (1,1) with sum=1 requires negative weight: {w_affine_3.tolist()}")

    # Q2: Nested optimization exam problem
    x1_q2 = np.array([2.0, 2.0])
    X0_q2 = np.array([[2.0, 6.0], [6.0, 2.0]])
    y1_q2 = np.array([17.0, 20.0, 31.0, 39.0])
    Y0_q2 = np.array([[20.0, 10.0], [25.0, 15.0], [30.0, 20.0], [35.0, 25.0]])
    z1_q2 = y1_q2[:2]
    Z0_q2 = Y0_q2[:2]

    for v_val in (0.0, 0.2, 0.4, 0.6, 0.8, 1.0):
        w_analytic = np.array([v_val, 1.0 - v_val])
        w_num = solve_scm_inner_qp(x1_q2, X0_q2, np.array([v_val, 1.0 - v_val]))
        assert np.allclose(w_analytic, w_num, atol=1e-6)
        syn_feat = X0_q2 @ w_analytic
        feat_loss = float((x1_q2 - syn_feat).T @ np.diag([v_val, 1.0 - v_val]) @ (x1_q2 - syn_feat))
        pre_syn = Z0_q2 @ w_analytic
        pre_mspe = float(np.mean((z1_q2 - pre_syn) ** 2))
        print(
            f"Q2 v={v_val:3.1f} | w=({w_analytic[0]:3.1f}, {w_analytic[1]:3.1f}) | "
            f"feat=({syn_feat[0]:3.1f}, {syn_feat[1]:3.1f}) | feat_loss={feat_loss:5.2f} | "
            f"pre_syn={pre_syn.tolist()} | pre_mspe={pre_mspe:6.2f}"
        )

    w_q2_star = np.array([0.6, 0.4])
    syn_q2 = Y0_q2 @ w_q2_star
    gaps_q2 = y1_q2 - syn_q2
    assert np.allclose(syn_q2, [16.0, 21.0, 26.0, 31.0])
    # Wait!! Check t=2 carefully!
    # At w=0.6: 0.6*25 + 0.4*15 = 15 + 6 = 21!
    # Earlier mental draft thought 20, so thank goodness we ran Python!!
    # Let's check: y1_q2[1] = 20 -> error at t=2 is 20 - 21 = -1!
    # Error at t=1 is 17 - 16 = +1!
    # MSPE = (1^2 + (-1)^2)/2 = 1.0!
    assert np.allclose(gaps_q2, [1.0, -1.0, 5.0, 8.0])
    pct3 = gaps_q2[2] / syn_q2[2] * 100.0
    pct4 = gaps_q2[3] / syn_q2[3] * 100.0
    print(f"Q2 optimal syn={syn_q2.tolist()}, gaps={gaps_q2.tolist()}, pct3={pct3:.2f}%, pct4={pct4:.2f}%")

    # Q4: Spillover on Q2's dataset
    # Suppose D1 at t=3 suffers a positive shock of +5 (30 -> 35)
    Y0_q4 = Y0_q2.copy()
    Y0_q4[2, 0] = 35.0
    syn_q4 = Y0_q4 @ w_q2_star
    gaps_q4 = y1_q2 - syn_q4
    assert np.isclose(syn_q4[2], 29.0)
    assert np.isclose(gaps_q4[2], 2.0)
    assert np.isclose(gaps_q4[2] - gaps_q2[2], -3.0)  # -0.6 * 5 = -3.0
    print(f"Q4 spillover t=3: syn={syn_q4[2]:.1f}, gap={gaps_q4[2]:.1f}, bias={gaps_q4[2]-gaps_q2[2]:.1f}")

    # Q5: Placebo & MSPE ratios
    units = [
        ("T", 1.0, 49.0),
        ("C1", 0.5, 4.5),
        ("C2", 1.5, 18.0),
        ("C3", 2.0, 20.0),
        ("C4", 3.0, 60.0),
        ("C5", 0.1, 6.0),
    ]
    t_pre = 1.0
    kept = [u for u in units if u[1] <= 2.0 * t_pre]
    print(f"Q5 kept under 2x pre-MSPE ({len(kept)}/{len(units)}): {[u[0] for u in kept]}")
    kept_sorted_post = sorted(kept, key=lambda u: u[2], reverse=True)
    print(f"Q5 kept sorted by post_MSPE: {[(u[0], u[2]) for u in kept_sorted_post]}")
    all_sorted_ratio = sorted([(u[0], u[2] / u[1]) for u in units], key=lambda x: x[1], reverse=True)
    print(f"Q5 all sorted by post/pre ratio: {all_sorted_ratio}")


if __name__ == "__main__":
    verify_u2_blueprint_example()
    verify_case_studies()
    verify_exam_questions()
