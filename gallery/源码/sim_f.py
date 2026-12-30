"""Reproduce the fixed-design F experiment for figure 4-10."""
from pathlib import Path
import json
import numpy as np

rng = np.random.default_rng(202604)
x = np.column_stack((np.ones(353), rng.standard_normal((353, 5))))
beta = np.array([1, .2, -.1, 0, 0, 0])
y = (x @ beta)[:, None] + rng.standard_normal((10_000, 353)).T
qr, _ = np.linalg.qr(x[:, :3])
qu, _ = np.linalg.qr(x)
ssr_r = np.square(y - qr @ (qr.T @ y)).sum(axis=0)
ssr_u = np.square(y - qu @ (qu.T @ y)).sum(axis=0)
f = ((ssr_r - ssr_u) / 3) / (ssr_u / 347)
hist, edges = np.histogram(f, bins=np.linspace(0, 8, 41))
record = {
    "n": len(f), "rejected": int((f > 2.631).sum()),
    "hist": hist.tolist(), "edges": edges.round(3).tolist()
}
Path(__file__).with_name("f-data.mjs").write_text(
    "export default " + json.dumps(record) + ";\n", encoding="utf-8"
)

