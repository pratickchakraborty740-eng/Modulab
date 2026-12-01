"""Regression: the simulation, adaptive and ML engines still behave correctly behind authentication."""
from app.core.metrics import measure_ber, theoretical_ber


def test_simulate_produces_real_ber(client, student):
    r = client.post("/api/simulate", json={"scheme": "QPSK", "snr_db": 10, "bit_count": 20000, "seed": 1}, headers=student)
    body = r.json()
    assert r.status_code == 200 and body["total_bits"] == 20000 and body["symbol_count"] == 10000
    assert body["error_bits"] == round(body["ber"] * body["total_bits"]) and 0 <= body["ber"] < 0.1
    assert body["source"] == "SIMULATED"


def test_simulate_custom_bits_and_validation(client, student):
    ok = client.post("/api/simulate", json={"scheme": "BPSK", "snr_db": 30, "bits": "10110010"}, headers=student)
    assert ok.status_code == 200 and ok.json()["total_bits"] == 8
    assert client.post("/api/simulate", json={"scheme": "BPSK", "snr_db": 10, "bits": "1012"}, headers=student).status_code == 422


def test_unimplemented_channel_is_501_not_fake_data(client, student):
    assert client.post("/api/simulate", json={"scheme": "QPSK", "snr_db": 10, "channel": "RAYLEIGH"}, headers=student).status_code == 501


def test_measured_ber_tracks_theory():
    for scheme, snr in (("QPSK", 8), ("16-QAM", 16), ("64-QAM", 24)):
        sim, th = measure_ber(scheme, snr, 400000, seed=11).ber, theoretical_ber(scheme, snr)
        assert 0.6 * th < sim < 1.6 * th, (scheme, sim, th)


def test_ber_ordering_across_schemes(client, student):
    r = client.post("/api/ber/sweep", json={"schemes": ["BPSK", "64-QAM"], "snr_min": 10, "snr_max": 10, "step": 1,
                                            "bits_per_point": 20000}, headers=student).json()["curves"]
    assert r["BPSK"][0]["ber"] < r["64-QAM"][0]["ber"]


def test_adaptive_never_picks_a_failing_scheme(client, student):
    for snr in (2, 6, 10, 14, 18, 22, 26, 30):
        d = client.post("/api/adaptive/select", json={"snr_db": snr, "target_ber": 1e-3}, headers=student).json()
        passing = [c for c in d["candidates"] if c["passes"]]
        if passing:
            assert d["recommended"] == max(passing, key=lambda c: c["spectral_efficiency"])["scheme"] and d["target_met"]
        else:
            assert d["target_met"] is False and "not achieved" in d["explanation"]


def test_adaptive_explanation_is_generated_from_the_numbers(client, student):
    a = client.post("/api/adaptive/select", json={"snr_db": 22, "target_ber": 1e-3}, headers=student).json()
    b = client.post("/api/adaptive/select", json={"snr_db": 8, "target_ber": 1e-2}, headers=student).json()
    assert a["explanation"] != b["explanation"] and "22.0 dB" in a["explanation"]


def test_timeline_steps_down_as_snr_falls(client, student):
    rows = client.post("/api/adaptive/timeline", json={"snr_sequence": [25, 15, 5], "target_ber": 1e-3}, headers=student).json()["rows"]
    eff = {"BPSK": 1, "QPSK": 2, "16-QAM": 4, "64-QAM": 6}
    orders = [eff[r["selected"]] for r in rows]
    assert orders == sorted(orders, reverse=True)


def test_dataset_and_csv(client, student):
    payload = {"samples": 60, "snr_min": 0, "snr_max": 30, "target_ber": 1e-3, "seed": 3}
    assert client.post("/api/dataset/generate", json=payload, headers=student).json()["stats"]["rows"] == 60
    csv = client.post("/api/dataset/csv", json=payload, headers=student).text
    assert csv.splitlines()[0].startswith("SNR,Noise_Level,BER_BPSK") and len(csv.splitlines()) == 61


def test_ml_train_predict_with_real_decision_path(client, student):
    t = client.post("/api/ml/train", json={"algorithm": "decision_tree", "samples": 400}, headers=student).json()
    assert t["accuracy"] > 0.8 and t["depth"] is not None
    p = client.post("/api/ml/predict", json={"model_id": t["model_id"], "snr": 22, "target_ber": 1e-3}, headers=student).json()
    assert p["prediction"] in ("BPSK", "QPSK", "16-QAM", "64-QAM") and 0 < p["confidence"] <= 1
    assert isinstance(p["decision_path"], list) and "rule_based_decision" in p
    t2 = client.post("/api/ml/train", json={"algorithm": "random_forest", "samples": 300, "n_estimators": 25}, headers=student).json()
    assert t2["accuracy"] > 0.8 and t2["depth"] is None


def test_unknown_model_is_404(client, student):
    assert client.post("/api/ml/predict", json={"model_id": "nope", "snr": 20}, headers=student).status_code == 404


def test_server_errors_do_not_leak_internals(client, student, monkeypatch):
    import app.main as m
    from fastapi.testclient import TestClient
    monkeypatch.setattr(m, "measure_ber", lambda *a, **k: (_ for _ in ()).throw(RuntimeError("secret /etc/passwd detail")))
    with TestClient(m.app, raise_server_exceptions=False) as c:
        r = c.get("/api/ber/point?scheme=QPSK&snr_db=10", headers=student)
    assert r.status_code == 500 and "secret" not in r.text and "Traceback" not in r.text
