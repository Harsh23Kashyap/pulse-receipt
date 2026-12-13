# Pulse Receipt: most of the primary gain is averaging

Completed scalar calibration diagnostic, independently checked and repeated. No full E-RIDER training, physical hardware or energy-efficiency improvement is claimed.

## Primary result

At 2,048 pulses and cycle-noise scale0.2, the 576 registered readout windows give:

| Rule | Reads | Mean squared reference error |
|---|---:|---:|
| Final device state | 1 | 0.0010165208236077327 |
| Last-eight mean | 8 | 0.0005124743389298429 |
| Guarded local affine fit, falling back to mean | 8 | 0.0005104903903302346 |

The candidate reduces MSE by1.983948599608407e-6 against the matched-read mean, about0.3871% relative to that control. It reduces MSE by0.0005060304332774982 against the one-read endpoint, but nearly all of that difference is already achieved by averaging. These are descriptive outcomes in the fixed authored cohort, not population estimates or evidence of physical energy savings.

Only41/576 primary fits pass all guards;535fall back to the mean. Across24devices, the primary matched-read gain is positive for7, negative for6 and within the registered1e-15tie tolerance for11. No population confidence interval or significance claim is made. The small net difference and losses do not support a robust general improvement claim. Accepted-only results are not the primary result.

## The full registered grid

| Cycle noise | Pulses | Accepted windows | Mean MSE reduction versus eight-read mean |
|---|---:|---:|---:|
| 0 | 128 | 144/144 | 0.07315628523921998 |
| 0 | 512 | 103/144 | 0.007725402819488569 |
| 0 | 2048 | 52/144 | 0.000029115468073117793 |
| 0.2 | 128 | 38/576 | 0.0011114488861475342 |
| 0.2 | 512 | 32/576 | −0.0001009792303132894 |
| 0.2 | 2048 | 41/576 | 0.000001983948599608407 |

The noisy512-pulse setting is a loss against the matched-read control. It remains in the results and application. Noise-free early transients provide excitation for local affine identification. Near a settled cycle, variation can become too small for an identifiable fit, so guards reject many windows. Under noise, local fits are often rejected as noncontractive or polarity-inconsistent. This interpretation is bounded to the simulated model, not a measured hardware finding.

All720 complete trajectories,1,474,560pulses and2,160budget rows are retained. There were0negative pulse multipliers and0clipped pulses in this frozen run. The predeclared illustration is D01(a=3/2,b=1/2), δ=1/64,512pulses, up-first, noise0. It is an anticipated noiseless illustration, not a representative primary noisy example.

## Why this is useful

A calibration receipt should show both pulse and read costs, the exact recent measurements, their phase, and whether a fitted estimate is identifiable. Pulse Receipt exposes these diagnostics and exports the selected source-bound record. It helps inspect an estimator; it does not certify deployment or predict downstream neural-network accuracy.

The candidate is ordinary local affine system identification. It fits separate up/down maps from seven transitions between eight readings and solves their balanced-response point. It never uses nominal device amplitudes or the true SP to fit. The true SP is a simulation scoring oracle, derived from response equality. Extra reads, no readout noise, scalar linear responses and shared trajectory data are explicit limitations. A separate physical experiment would be needed to assess readout cost, read noise, nonlinear response, changing device parameters, array effects and actual training performance.

## Source and reproduction

Xiao, Li, Wu, Gokmen and Chen, arXiv2602.21321v2, all36physicalpages including proofs, appendices and Tables1–10 read. Rendered6/32inspected. Relevant upstream sources pinned51f6e7fedadf54cc08d3251b898f70366eb3a75a; selective reading coverage in PAPER_READ_LEDGER.md. Supplied custom extension targetsLinux/Python3.10/x86_64/CUDA and was not executed on this Mac. No author code or PDFs are redistributed.

Prospective scientific freeze727d45e preceded scoring. First full collection preserved46bd694 before fresh collection; fresh preserved613bb63. All three scientificJSON files are byte-identical. Collector uses direct pulse increments; independent checker uses affine-form recurrences for every pulse (1e-12 tolerance), exact rational pair-difference regression for every readout, every guard/fallback and all aggregates. It imports no collector. Scientific model bounds use positive τmin=τmax=1 and physical interval[-1,1]; no signed-bound convention is silently mixed.

Soft-bound response vanishes at saturation; this full clipped interval is not asserted to satisfy the theorem's global positive-qmin assumption. This diagnostic does not test or refute RIDER convergence. Authored device parameters, ideal readouts and finite Gaussian streams are not natural or independent hardware validation datasets. No author endorsement, advising availability or outreach is implied.
