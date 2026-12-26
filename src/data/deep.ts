/**
 * The deep walkthrough for each case file: separate pipelines, an end-to-end walk of
 * one real input, and a gallery of images that are NOT the runway card, so nothing repeats.
 */
export type Stage = { label: string; sub?: string };
export type Pipeline = { name: string; kind: string; stages: Stage[]; note?: string };
export type Shot = { src: string; note: string };
export type Deep = { alt: Shot; gallery: Shot[]; pipelines: Pipeline[]; walk: { t: string; b: string }[]; in?: string; end?: string };

export const DEEP: Record<string, Deep> = {
  forge: {
    end: "a verdict with reasons",
    in: "one suspicious upload",
    alt: { src: "/work/forge-audio.jpg", note: "Audio forensics · waveform + spectrogram (illustration)" },
    gallery: [{ src: "/work/forge-audio.jpg", note: "Audio pipeline · LFCC features over a flagged segment (illustration)" }],
    pipelines: [
      {
        name: "Text", kind: "AI-written text",
        stages: [
          { label: "Ingest", sub: "TXT · DOCX · PDF · paste" },
          { label: "Clean + segment", sub: "sentences · tokens" },
          { label: "Stylometry", sub: "burstiness · function words" },
          { label: "TF-IDF n-grams", sub: "char + word" },
          { label: "SBERT embeddings", sub: "sentence semantics" },
          { label: "Ensemble classifier", sub: "human vs generated" },
          { label: "SHAP", sub: "per-sentence attribution" },
        ],
      },
      {
        name: "Image", kind: "synthetic / edited images",
        stages: [
          { label: "Ingest", sub: "JPG · PNG · WEBP" },
          { label: "Integrity", sub: "EXIF · OCR" },
          { label: "Normalise", sub: "resize · colour" },
          { label: "EfficientNetB0", sub: "deep features" },
          { label: "Random Forest head", sub: "real vs generated" },
          { label: "Grad-CAM", sub: "where it looked" },
        ],
      },
      {
        name: "Audio", kind: "cloned voices",
        stages: [
          { label: "Ingest", sub: "WAV · MP3 · FLAC" },
          { label: "Resample + trim", sub: "Librosa" },
          { label: "LFCC frames", sub: "linear cepstrum" },
          { label: "CNN", sub: "local spectral cues" },
          { label: "BiLSTM", sub: "temporal context" },
          { label: "27 acoustic params", sub: "pitch · jitter · shimmer…" },
        ],
      },
      {
        name: "Video", kind: "deepfake video",
        stages: [
          { label: "Frame sampling", sub: "OpenCV" },
          { label: "RetinaFace", sub: "face crops" },
          { label: "EfficientNetB0", sub: "features per frame" },
          { label: "Temporal analysis", sub: "consistency over time" },
        ],
        note: "Consecutive suspicious frames become one segment on the timeline, so an investigator can go straight to the moment.",
      },
      {
        name: "Evidence", kind: "shared by all four",
        stages: [
          { label: "Hash on ingest", sub: "SHA-256" },
          { label: "Verdict + reasons", sub: "score · SHAP · heatmap" },
          { label: "Investigator console", sub: "React" },
          { label: "Forensic PDF", sub: "html2canvas · jsPDF" },
        ],
      },
    ],
    walk: [
      { t: "An officer uploads a voice note", b: "The file is hashed the moment it lands, so anyone can later prove the evidence wasn't altered after submission." },
      { t: "The router reads its type", b: "Audio goes to the audio service; a screenshot of a chat would have gone to the image service and through OCR instead." },
      { t: "The model listens in frames", b: "LFCC features expose the flat, over-smooth spectrum that voice cloners leave behind. The CNN finds local cues, the BiLSTM checks them over time." },
      { t: "It explains itself", b: "Contributions from 27 acoustic parameters show which properties pushed the verdict, instead of just printing a percentage." },
      { t: "It leaves a paper trail", b: "Verdict, reasons and hash go into a forensic PDF the investigator can attach to the case." },
    ],
  },

  aneye: {
    end: "a readable diagnosis",
    in: "one fundus photograph",
    alt: { src: "/work/aneye-vessels.jpg", note: "Retinal vessel mask from the anatomy module" },
    gallery: [
      { src: "/work/aneye-confusion.jpg", note: "Held-out confusion matrix · 8 ODIR-5K classes" },
      { src: "/work/aneye-vessels.jpg", note: "Anatomy · vessel segmentation mask" },
    ],
    pipelines: [
      {
        name: "Data", kind: "ODIR-5K",
        stages: [
          { label: "ODIR-5K", sub: "paired left / right eyes" },
          { label: "Metadata", sub: "8 class labels" },
          { label: "Stratified split", sub: "train · valid · test" },
          { label: "Class weights", sub: "N / (C · nᵢ)" },
        ],
      },
      {
        name: "CycleGAN", kind: "cross-camera domain translation",
        stages: [
          { label: "Domain A", sub: "ODIR-5K cameras" },
          { label: "Domain B", sub: "APTOS · IDRiD cameras" },
          { label: "G: A → B", sub: "generator" },
          { label: "F: B → A", sub: "generator" },
          { label: "Cycle loss", sub: "F(G(a)) ≈ a" },
          { label: "Style-mapped fundus", sub: "added to training" },
        ],
        note: "Unpaired translation lets the classifier see other cameras' colour and illumination without new labels.",
      },
      {
        name: "Training", kind: "eight-class classifier",
        stages: [
          { label: "Albumentations", sub: "flip · rotate ±10° · CLAHE" },
          { label: "Photometric", sub: "brightness · noise · blur" },
          { label: "EfficientNet-B0", sub: "timm · ImageNet init" },
          { label: "Weighted CE", sub: "rare classes count" },
          { label: "Validate", sub: "per-class confusion" },
          { label: "Checkpoint", sub: "best model" },
        ],
      },
      {
        name: "Inference", kind: "served to the workstation",
        stages: [
          { label: "Preprocess", sub: "same transforms" },
          { label: "Predictor", sub: "softmax · 8 classes" },
          { label: "Operating points", sub: "calibrated thresholds" },
          { label: "Disease info", sub: "plain-language card" },
          { label: "FastAPI", sub: "→ React workstation" },
        ],
      },
    ],
    walk: [
      { t: "A photo from an unfamiliar camera", b: "Different sensors tint and light the retina differently. CycleGAN-translated training data means this doesn't look foreign to the model." },
      { t: "Eight questions at once", b: "One EfficientNet pass scores Normal, DR, Glaucoma, Cataract, AMD, Hypertensive retinopathy, Myopia and Other." },
      { t: "Thresholds, not argmax", b: "Each class is compared with its own calibrated operating point, so a rare disease isn't drowned out by 'Normal'." },
      { t: "Readable output", b: "The predictor attaches disease information and the workstation shows it next to the image." },
    ],
  },

  netraai: {
    end: "routed, and it scales",
    in: "one screening, one district",
    alt: { src: "/work/netraai-twin.jpg", note: "Live site · rural digital twin" },
    gallery: [
      { src: "/work/netraai-workstation.jpg", note: "Live site · clinical workstation, 9-step workflow" },
      { src: "/work/netraai-evidence.jpg", note: "Live site · one screening decision, multiple evidence networks" },
      { src: "/work/netraai-twin.jpg", note: "Live site · MATLAB Simulink / SimEvents digital twin" },
      { src: "/work/netraai-scan.jpg", note: "Structural overlay on a fundus image" },
    ],
    pipelines: [
      {
        name: "Screening engine", kind: "Python · FastAPI",
        stages: [
          { label: "Acquire", sub: "fundus upload" },
          { label: "Quality engine", sub: "focus · light · contrast · FOV" },
          { label: "DR grading net", sub: "ICDR 0–4 + RDR" },
          { label: "512² slicing", sub: "overlapping tiles" },
          { label: "Lesion net", sub: "MA · HE · EX · SE" },
          { label: "Anatomy", sub: "disc · fovea · vessels" },
          { label: "Safety evidence", sub: "VB/IRMA · NV · VH" },
          { label: "RDR calibration", sub: "locked threshold" },
          { label: "Explain", sub: "Grad-CAM · P-Score" },
          { label: "TRACE-DR", sub: "T-Score → route" },
          { label: "Report", sub: "PDF" },
        ],
      },
      {
        name: "Digital twin", kind: "MATLAB R2026a · Simulink / SimEvents",
        stages: [
          { label: "Arrivals", sub: "every 86.4 s · 100k/yr" },
          { label: "Camera queue", sub: "acquisition waiting" },
          { label: "Camera pool", sub: "120 s capture" },
          { label: "Quality gate", sub: "recapture loop · 20 s" },
          { label: "Network", sub: "5 MB · 50 ms store-forward" },
          { label: "NetraAI service", sub: "3.384 s" },
          { label: "TRACE router", sub: "80.11 / 9.95 / 9.94 %" },
          { label: "Specialist · review", sub: "30 s · 45 s" },
        ],
      },
      {
        name: "Scenario sweep", kind: "147 × 24-hour simulations",
        stages: [
          { label: "3 camera counts", sub: "×" },
          { label: "7 bandwidths", sub: "×" },
          { label: "7 recapture levels", sub: "= 147 runs" },
          { label: "Utilisation", sub: "camera 73.1% · AI 3.9%" },
          { label: "Verdict", sub: "STABLE" },
        ],
      },
    ],
    walk: [
      { t: "A health worker photographs an eye", b: "Before any grading, the quality engine checks focus, illumination, contrast and field of view. A bad photo goes back for recapture; it is never quietly called normal." },
      { t: "Two networks look independently", b: "A whole-retina grader predicts ICDR 0–4. A high-resolution branch slices the image into 512² tiles and finds microaneurysms, haemorrhages and exudates." },
      { t: "The evidence has to agree", b: "TRACE-DR compares the grade against the lesions, checks that Grad-CAM points at pathology, and produces a trust score." },
      { t: "Routed, not just labelled", b: "Routine, human review or ophthalmology, with a locked referral threshold so sensitivity stays where it was validated." },
      { t: "Then the whole district is simulated", b: "The same routing contract runs inside a Simulink / SimEvents model of cameras, network and specialists across 147 scenarios. Every one came back stable." },
    ],
  },

  ashaconnect: {
    end: "done, and spoken back",
    in: "one spoken sentence",
    alt: { src: "/work/asha-automation.jpg", note: "Care automation · reports, reminders and queue (illustration)" },
    gallery: [{ src: "/work/asha-automation.jpg", note: "Care automation workspace (illustration)" }],
    pipelines: [
      {
        name: "Voice AI", kind: "speech in, real actions out",
        stages: [
          { label: "Microphone", sub: "Hindi · Hinglish · English · Nepali" },
          { label: "Web Audio", sub: "16 kHz PCM frames" },
          { label: "WebSocket", sub: "staff token checked" },
          { label: "Voice service", sub: "FastAPI" },
          { label: "Gemini Live", sub: "native audio · function call" },
          { label: "Action gateway", sub: "allow-list · name match" },
          { label: "AWAMS API", sub: "authenticated call" },
          { label: "Spoken reply", sub: "+ receipt in voice dock" },
        ],
      },
      {
        name: "Full stack", kind: "the same records, by hand",
        stages: [
          { label: "Staff workspace", sub: "React 18 + Vite" },
          { label: "REST", sub: "HTTPX · JSON" },
          { label: "FastAPI", sub: "Pydantic schemas" },
          { label: "JWT · RBAC", sub: "role per staff" },
          { label: "Audit log", sub: "every action" },
          { label: "SQLAlchemy", sub: "SQLite / DB URL" },
        ],
      },
      {
        name: "Care automation", kind: "runs on its own",
        stages: [
          { label: "Hourly scheduler", sub: "in-process" },
          { label: "Scan", sub: "visits · vaccines · pregnancies" },
          { label: "De-duplicate", sub: "one reminder per event" },
          { label: "Outbound queue", sub: "WhatsApp-ready" },
          { label: "ReportLab", sub: "individual · family · PHC" },
          { label: "Report history", sub: "downloadable" },
        ],
      },
    ],
    walk: [
      { t: "“Sunita ka agla ANC visit kab hai?”", b: "The worker just talks. Audio streams as PCM over a WebSocket that has already checked her staff token." },
      { t: "Gemini Live decides what to do", b: "It answers with a function call, not free text, so it can only ask for operations the gateway has declared." },
      { t: "The gateway grounds the name", b: "'Sunita' is matched against real beneficiaries. Two matches? It asks which one instead of guessing." },
      { t: "The API does the work", b: "The same JWT, RBAC and audit path that the web workspace uses; destructive actions wait for a spoken confirmation." },
      { t: "Only then does it speak", b: "The agent can't claim success until the API confirms, and a receipt appears in the voice dock." },
    ],
  },

  atlas: {
    end: "a map that admits doubt",
    in: "one hour of the ionosphere",
    alt: { src: "/work/atlas-constellations.jpg", note: "GNSS source snapshot · pierce points, 11 May 2024" },
    gallery: [
      { src: "/work/atlas-constellations.jpg", note: "Source snapshot · ionospheric pierce points and receivers" },
      { src: "/work/atlas-benchmark.jpg", note: "Independent-date benchmark · RMSE per method" },
      { src: "/work/atlas-coverage.jpg", note: "Calibration: aggregate coverage hides storm under-coverage" },
    ],
    pipelines: [
      {
        name: "Data", kind: "MIT Madrigal GNSS TEC",
        stages: [
          { label: "LOS TEC", sub: "instrument 8000 · kindat 3505" },
          { label: "Quality filter", sub: "elevation · gaps" },
          { label: "Thin shell", sub: "350 km pierce points" },
          { label: "Slant → vertical", sub: "mapping function" },
          { label: "Solar-relative coords", sub: "unit sphere" },
          { label: "Context / targets", sub: "targets withheld" },
        ],
      },
      {
        name: "Model", kind: "trend + calibrated residuals",
        stages: [
          { label: "Spherical trend", sub: "degree 2 · regularised" },
          { label: "Residuals", sub: "obs − trend" },
          { label: "Variogram", sub: "fitted locally" },
          { label: "Residual Kriging", sub: "calibrated" },
          { label: "Graph fusion", sub: "optional extension" },
          { label: "VTEC field", sub: "global map" },
        ],
      },
      {
        name: "Evaluation", kind: "frozen before testing",
        stages: [
          { label: "Train", sub: "10 May 2024" },
          { label: "Develop", sub: "11 May 2024" },
          { label: "Freeze", sub: "no more tuning" },
          { label: "4 unseen dates", sub: "83 cases / budget" },
          { label: "Baselines", sub: "IDW · Kriging · MLP · SIREN" },
          { label: "Intervals", sub: "distance-conditioned" },
        ],
      },
    ],
    walk: [
      { t: "Scattered measurements", b: "Each signal a receiver picks up gives one slant measurement. They cluster over North America and Europe and leave oceans empty." },
      { t: "A smooth global guess first", b: "A regularised spherical trend in solar-relative coordinates captures the day-night structure." },
      { t: "Then local corrections", b: "Kriging on the residuals adds detail where data exists and backs off where it doesn't." },
      { t: "An honest error bar", b: "Prediction intervals widen with distance from the nearest observation, so the map says where it is guessing." },
    ],
  },

  pulse: {
    end: "fresher state",
    in: "one snapshot, one client",
    alt: { src: "/work/pulse-results.jpg", note: "Measured: fixed 60 Hz vs PULSE-Risk" },
    gallery: [{ src: "/work/pulse-results.jpg", note: "30 s UDP bot run, combined impairments · measured" }],
    pipelines: [
      {
        name: "Runtime", kind: "every tick",
        stages: [
          { label: "World", sub: "authoritative · 180 Hz" },
          { label: "Encoder", sub: "256 → 35 B" },
          { label: "Scheduler", sub: "15–90 Hz per client" },
          { label: "UDP", sub: "binary transport" },
          { label: "Impairments", sub: "loss · delay · collapse" },
          { label: "Client", sub: "prediction · interpolation" },
        ],
      },
      {
        name: "Learning", kind: "offline, counterfactual",
        stages: [
          { label: "Fork simulator", sub: "try each rate" },
          { label: "500 ms outcome", sub: "AoI · bytes · drops" },
          { label: "69,000 examples", sub: "18 causal features" },
          { label: "LightGBM", sub: "240 iterations" },
          { label: "Rate scorer", sub: "pick the best" },
        ],
      },
      {
        name: "Feedback", kind: "closing the loop",
        stages: [
          { label: "Receiver telemetry", sub: "delayed, as in reality" },
          { label: "Controller", sub: "PULSE-Risk" },
          { label: "Observatory", sub: "AoI · bandwidth · decisions" },
        ],
      },
    ],
    walk: [
      { t: "The network gets worse", b: "Telemetry from the client reports rising delay and loss, a few hundred milliseconds late." },
      { t: "The controller weighs options", b: "LightGBM scores each candidate rate by what it learned from forked, counterfactual futures." },
      { t: "It sends less, not more", b: "Lowering the rate avoids filling the queue, so the snapshots that do arrive are fresher." },
      { t: "Measured, not claimed", b: "Mean age of information fell from 156 to 93 ms at half the bandwidth, with zero queue drops." },
    ],
  },

  wematch: {
    end: "a decision with a receipt",
    in: "one recommendation",
    alt: { src: "/work/wematch-case.jpg", note: "Live site · case study, 7 recorded scenarios" },
    gallery: [{ src: "/work/wematch-case.jpg", note: "Live site · from conversation to decision" }],
    pipelines: [
      {
        name: "Policy", kind: "what the candidate said",
        stages: [
          { label: "Conversation", sub: "intent · feedback" },
          { label: "Interpret", sub: "parser · Qwen2.5-3B" },
          { label: "Propose", sub: "LLM may only suggest" },
          { label: "Approve", sub: "human in the loop" },
          { label: "Policy ledger", sub: "versioned · SQLite" },
        ],
      },
      {
        name: "Evidence", kind: "what the listing says",
        stages: [
          { label: "Captures", sub: "reviewed postings" },
          { label: "Canonical vacancy", sub: "aliases merged" },
          { label: "Version + diff", sub: "change detection" },
          { label: "Structured facts", sub: "conflicts kept" },
          { label: "Invalidate stale", sub: "old evidence expires" },
        ],
      },
      {
        name: "Delivery", kind: "what gets sent",
        stages: [
          { label: "Host ranking", sub: "order preserved" },
          { label: "Reliability gate", sub: "deterministic" },
          { label: "Decision", sub: "send · verify · exclude · suppress" },
          { label: "Audit + advice", sub: "evidence-linked" },
        ],
      },
    ],
    walk: [
      { t: "“Stop showing me this company”", b: "The language model proposes a policy; nothing is enforced until it's approved and written to the ledger." },
      { t: "The same job, renamed", b: "A reposted vacancy under a new title is resolved to the same canonical identity, so the exclusion still applies." },
      { t: "Missing proof means verify", b: "If a mandatory fact like stipend isn't in the evidence, the gate returns verify, never send." },
      { t: "Every decision has a receipt", b: "Each outcome links to the policy and the evidence that produced it." },
    ],
  },

  digidarshan: {
    end: "a calmer queue",
    in: "one festival morning",
    alt: { src: "/work/digidarshan-forecast.jpg", note: "Forecast → slot allocation (illustration)" },
    gallery: [{ src: "/work/digidarshan-forecast.jpg", note: "Forecast curve flattened by dynamic slots (illustration)" }],
    pipelines: [
      {
        name: "AI workflow", kind: "from the README",
        stages: [
          { label: "Visitor data", sub: "bookings · footfall" },
          { label: "Historical analysis", sub: "seasonality · festivals" },
          { label: "Prediction engine", sub: "inflow forecast" },
          { label: "Congestion forecast", sub: "risk per hour" },
          { label: "Slot allocation", sub: "dynamic" },
          { label: "Live dashboard", sub: "command centre" },
        ],
      },
      {
        name: "Booking", kind: "pilgrim side",
        stages: [
          { label: "Pilgrim portal", sub: "Next.js" },
          { label: "Slot request", sub: "date · time · group" },
          { label: "Capacity check", sub: "booking engine" },
          { label: "JWT", sub: "roles" },
          { label: "PostgreSQL", sub: "confirmed" },
        ],
      },
      {
        name: "Command centre", kind: "operator side",
        stages: [
          { label: "Live occupancy", sub: "visitor tracking" },
          { label: "Analytics", sub: "trends · peaks" },
          { label: "Alerts", sub: "thresholds" },
          { label: "WebSockets", sub: "real-time push" },
          { label: "Controls", sub: "emergency actions" },
        ],
      },
    ],
    walk: [
      { t: "History predicts the rush", b: "Past festival days and current bookings feed an hourly inflow forecast." },
      { t: "Slots spread the crowd", b: "Hours forecast above safe capacity lose slots; quieter hours gain them." },
      { t: "Operators see it live", b: "Occupancy and alerts stream to the command centre over WebSockets." },
    ],
  },

  hackpath: {
    end: "a problem worth building",
    in: "one team, 36 hours",
    alt: { src: "/work/hackpath-team.jpg", note: "Running locally · Team DNA capability graph" },
    gallery: [{ src: "/work/hackpath-team.jpg", note: "Running locally · Team DNA, skills kept apart from interests" }],
    pipelines: [
      {
        name: "Profile", kind: "who is actually building",
        stages: [
          { label: "Members", sub: "role · level" },
          { label: "Skills", sub: "what they can do" },
          { label: "Interests", sub: "kept separate" },
          { label: "Resume / GitHub", sub: "extracted signals" },
          { label: "Team profile", sub: "aggregate" },
        ],
      },
      {
        name: "Ranking", kind: "transparent, deterministic",
        stages: [
          { label: "226 statements", sub: "SIH 2026 JSON" },
          { label: "Skill coverage", sub: "× 0.52" },
          { label: "Feasibility", sub: "difficulty · hardware · hours · × 0.33" },
          { label: "Beginner signal", sub: "× 0.15" },
          { label: "Fit score", sub: "sorted" },
          { label: "Gaps", sub: "covered vs missing" },
        ],
      },
      {
        name: "Dossier", kind: "what to build next",
        stages: [
          { label: "The crux", sub: "one sentence" },
          { label: "MVP scope", sub: "must build" },
          { label: "Hidden requirements", sub: "easy to miss" },
          { label: "Architecture", sub: "suggested" },
          { label: "Risks + data", sub: "direction" },
        ],
      },
    ],
    walk: [
      { t: "Four people, 36 hours", b: "The team enters roles, levels, skills and interests, or pulls skills from a resume or GitHub profile." },
      { t: "Every statement is scored", b: "All 226 are ranked on skill coverage, feasibility given the hours and hardware, and whether beginners can contribute." },
      { t: "Gaps are shown, not hidden", b: "Each pick lists what the team already covers and what it would still have to learn or find." },
      { t: "Then a plan", b: "The dossier turns the chosen statement into an MVP scope, hidden requirements, an architecture and risks." },
    ],
  },

  flint: {
    end: "a cause, or an honest \"inconclusive\"",
    in: "one flaky test",
    alt: { src: "/work/flint-benchmarks.jpg", note: "Controlled pytest benchmarks · 5 of 5 diagnosed" },
    gallery: [{ src: "/work/flint-benchmarks.jpg", note: "Controlled pytest benchmarks · 25 of 80 units used" }],
    pipelines: [
      {
        name: "Investigation", kind: "one diagnosis, step by step",
        stages: [
          { label: "Failing test", sub: "target + context" },
          { label: "Hypotheses", sub: "six, uniform priors" },
          { label: "Affordable actions", sub: "within budget" },
          { label: "EIG / cost", sub: "pick the best" },
          { label: "Run", sub: "fresh pytest process" },
          { label: "Update", sub: "Bayes on PASS / FAIL" },
          { label: "Stop or abstain", sub: "0.90 over two contexts" },
        ],
      },
      {
        name: "Replay", kind: "order dependence",
        stages: [
          { label: "Two tests", sub: "A and B" },
          { label: "Alone", sub: "each in isolation" },
          { label: "Both orders", sub: "A→B and B→A" },
          { label: "Compare", sub: "outcome per order" },
          { label: "Candidate", sub: "order-dependent pair" },
        ],
      },
      {
        name: "Evaluation", kind: "matched policies",
        stages: [
          { label: "7 mechanisms", sub: "5 known + 2 out-of-model" },
          { label: "Budgets", sub: "4 · 8 · 12 · 16" },
          { label: "Noise", sub: "clean · noisy · severe" },
          { label: "Policies", sub: "random · fixed · adaptive" },
          { label: "25,200 runs", sub: "100 seeds" },
        ],
      },
    ],
    walk: [
      { t: "A test fails only sometimes", b: "Six explanations start equally likely: stable, order, environment, an interaction, persistent, or something unmodelled." },
      { t: "Pick the most useful experiment", b: "Every affordable run is scored by how much it should reduce uncertainty per unit of test time." },
      { t: "Run it in a clean process", b: "The target runs alone or after another test, with the environment strict or relaxed, and the outcome updates the beliefs." },
      { t: "Stop with evidence", b: "After four experiments and 6 of 16 units, the interaction hypothesis passes 0.90 and the JSON report keeps every step." },
    ],
  },
};
