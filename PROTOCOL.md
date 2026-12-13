# Pulse Receipt — prospective calibration protocol

## Question and scope

Can a short, phase-labelled readout of alternating calibration pulses estimate a device's symmetric point more accurately than its final state or a simple average, at an explicit read budget? Use the soft-bound response submodel in Xiao et al., arXiv2602.21321v2, Eq103–109 and the inspected upstream pulse implementation. This is a CPU-feasible calibration diagnostic and application extension. It is not a full native E-RIDER/RIDER, neural-network training, AIHWKit benchmark, physical device or energy-efficiency reproduction.

The source artifact requires a custom Linux/Python3.10/x86_64 CUDA extension. No matching extension has been installed or run on this Mac. Relevant source was read; no upstream code will be copied into the public project. Preserve the source-version and implementation ledger.

## Fixed cohort and acquisition

24 authored scalar cells; normalized physical bounds [-1,1]. Positive slope amplitudes a,b in {1/4,2/4,...,7/4}. D01 has a=3/2,b=1/2 as an anticipated illustrative case. Select the other23 distinct ordered pairs with fixed seed91300 from the remaining48 pairs. These are not measured hardware or independent natural validation datasets.

q+(w)=a(1-w), q−(w)=b(1+w). Positive pulse: w←w+δ q+(w)(1+σz); negative: w←w−δ q−(w)(1+σz); clip to [-1,1] after every pulse. Initial state -1/2. True SP solves q+=q−, hence (a−b)/(a+b), independently checked by direct response equality. Positive lower-magnitude τmin=τmax=1 convention is explicit. Do not mix it with a signed lower bound when interpreting the source Eq110.

Granularity δ∈{1/16,1/64,1/256}; both starting pulse phases (up-first/down-first). Cycle noise σ=0 with one trajectory per setting; σ=0.2 with four independent fixed Gaussian noise streams per setting. Noise0 has no replicated pseudo-samples. Total24×3×2×(1+4)=720 trajectories, each2048pulses; score budgets N∈{128,512,2048}, giving2160 endpoint rows. Freeze exact seed formula/cohort/runner/checker before producing outcomes. No tuning, exclusions or reruns after inspection.

Readout noise is absent. This is an ideal, additional-read diagnostic. Quantify read costs rather than calling an estimator free. Record any negative Gaussian pulse multiplier and any clipping, without removing those trajectories.

## Estimators and controls

1. Final-state control: w_N, one read after N pulses, closely related to the source calibration return value. It may depend on final pulse polarity; do not characterize that as a main-theorem failure.
2. Matched-read strong control: mean(w_{N−7},...,w_N), eight readouts from the same trajectory; no extra pulses.
3. Candidate: fit separate affine up/down response maps using all seven transitions between those eight states. For each polarity, ordinary least squares maps x=w_{t−1} to y=w_t. With fitted maps U(w)=r_u w+t_u and D(w)=r_d w+t_d, solve U(w)−w=w−D(w): w_hat=−(t_u+t_d)/(r_u+r_d−2). This is ordinary local system identification, not a new general learning algorithm.

Frozen fit guards: at least two transitions of each polarity; each centered x-sum-of-squares>1e−20; slopes in [0,1); up intercept≥0 and down intercept≤0; |r_u+r_d−2|>1e−10; inferred SP finite and within [-1,1]. Otherwise fall back to the eight-read mean and retain a reason. Keep the raw fit/acceptance diagnostics; all candidate rows, including fallbacks, count in primary scoring. These implementation choices are fixed before the scientific freeze and will not be changed after reading outcomes.

No fit reads the true SP or nominal amplitudes. The extra source parameters are scoring oracle information only. Reconstruct every stored readout independently; verify all estimator outputs and guard outcomes. Compare candidate against both controls, especially the matched-read mean. Do not promote a conditional accepted-fit result as the unconditional result.

## Outcomes and limits

Primary: final-budget2048, σ=0.2, paired squared-reference-error reduction versus the matched-read mean. Average within each authored device over the registered δ/phase/replicate settings, then average over24devices. Report signs, fallbacks and exact descriptive mean; no natural-population significance claim. Secondary: comparison to final-state control, full budget curves, noiseless phase sensitivity, parameter-cell stratification, clipping/negative-multiplier counts and read costs. Retain every result, including losses and ties. No physical energy or downstream training-quality implication without running those experiments.

Initial noiseless illustration can be D01, δ1/64, N512, up-first. It is anticipated from the model, not a blindly discovered or representative case. If another example is highlighted after outcomes, label its selection posthoc and retain all720 trajectories/2160 rows in the tool.

Source soft bounds vanish at the saturation boundaries, so a global positive qmin assumption from Definition2.1 is not asserted for this entire clipped interval. The scalar diagnostic does not test or refute the paper's convergence theorem. The original experiments use heterogeneous array presets and training architectures; this cohort is deliberately separate and must be described as such.

## Application and release acceptance

Pulse Receipt: a useful calibration review desk with labelled up/down pulses, observed state trace, true SP shown only as a simulation reference, eight-read window, fit acceptance/fallback reasons, matched-read comparison and source-bound export. Include pulse/read budget accounting, all cohort settings, accessible static stepping plus finite optional replay and clear simulation limits. Short opening, useful example first, details progressively disclosed. No invented hardware photographs or animated claims of energy savings.

Before completion: independently checked first collection; preserve before unchanged fresh collection; reproduction proof; every runtime projection joined to science; local native controls/editor/export/failure recovery/responsive QA; original scientific seals; curated safe public history; GitHub+Pages success at the exact current head; actual artifact/local/hosted body verification; native hosted interaction; honest performance-test outcome and manual gaps. No Gmail or outreach.

Implementation details fixed before scoring: the seed is 9130000 +10000*zero_based_cell +1000*zero_based_granularity +100*phase_index +10*noise_index +replicate. Python Random.gauss supplies the common per-pulse noise; noise-free runs consume no draws. Every one of 2,049 states per trajectory is retained. Pulse recurrence uses binary64; independent affine-form recurrence must agree at relative/absolute1e-12. Fit and fallback arithmetic uses exact rational values of the stored shortest-decimal window, with all rational guard comparisons exact; saved coefficients are rendered as floats. Independent pair-difference regression must match all fit and guard outputs. Summary device gains within1e-15 count as ties. The checker imports no collector. Full first outputs are preserved before fresh output into a new directory, and all three scientificJSON files must be byte-identical.
