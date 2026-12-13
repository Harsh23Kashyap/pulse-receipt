# Pulse Receipt

A phase-labelled calibration review desk related to [Dynamic Symmetric Point Tracking](https://arxiv.org/abs/2602.21321v2), by Xiao, Li, Wu, Gokmen and Chen.

[Open the review desk](https://harsh23kashyap.github.io/pulse-receipt/)

Does fitting the pulse response beat averaging the same eight readings? In this authored scalar study, the primary difference is small: MSE 0.0005104904 for the guarded fit versus 0.0005124743 for the matched-read mean. Only 41/576 primary fits pass the guards; the other 535 use the mean. Across 24 devices, 7 improve, 6 worsen and 11 tie. Nearly all of the larger gain against a one-read endpoint is already explained by averaging.

Inspect every device/noise/phase/granularity/stream/budget setting, its saved eight-reading window, inferred reference, fit guard and explicit read costs. The default is the predeclared noiseless D01 illustration, not a representative primary noisy case. The noisy 512-pulse loss remains visible. See [FINDINGS.md](FINDINGS.md) for all results and limits.

## Reproduce

Python 3.10+ standard library; Node only for JavaScript syntax checking. No model, GPU or backend dependency.

```sh
python3 verify_release.py
python3 -m http.server 8000 --directory website
```

Run a new collection into a fresh directory:

```sh
python3 collect.py /tmp/pulse-receipt-reproduction
python3 check.py /tmp/pulse-receipt-reproduction
```

Keep the preserved first/fresh directories unchanged. The independent checker recomputes 1,474,560 pulse updates, every readout and exact rational fit/guard, and all aggregates without importing the collector. All three scientific JSON files are byte-identical across the saved collections. `FREEZE.json` seals the original protocol, cohort and code. Browser payloads expose all 2,160 budget rows with exact eight-read windows; overview traces sample every 32nd state. All 720 trajectories, each with 2,049 states, are saved in results.

## Scope and source

Ordinary local affine system identification on stationary scalar soft-bound responses, with ideal readouts. No full E-RIDER/RIDER training, original AIHWKit benchmark, hardware experiment, read-energy measurement or downstream accuracy improvement was reproduced. The supplied author binary is Linux / Python 3.10 / x86-64 / CUDA specific and was not executed on this Mac. Extra reads and fallbacks are part of the result.

The pinned 36-page paper, references, proofs and appendices were read fully. Relevant upstream source-reading boundaries are in [PAPER_READ_LEDGER.md](PAPER_READ_LEDGER.md). The entire author repository was not read or executed. No author code or source PDFs are redistributed; all scientific attribution remains with the source authors.

[QA.md](QA.md) records native checks, failures and remaining manual gaps. Notes use browser-local storage. Exported receipts include exact saved values, source hashes and personal notes. Scientific values are read-only.

Independent project by Harsh Kashyap. No author endorsement, affiliation, advising availability or deployment certification is implied.
