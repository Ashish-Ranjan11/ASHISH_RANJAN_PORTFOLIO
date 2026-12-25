/**
 * Project content. Every architecture uses the same five lanes and every system design
 * the same five headings, so the case files read consistently. All facts are taken from
 * each repository's README (and the live sites where they exist).
 */
export const LANES = ["SOURCE", "INGEST", "INTELLIGENCE", "DECISION", "DELIVERY"] as const;
export const SYSTEM_KEYS = ["Data", "Models", "Backend", "Interface", "Reliability"] as const;

export type Node = { id: string; label: string; sub?: string; lane: number; row: number };
export type Edge = [string, string, string?, boolean?]; // from, to, label, feedback (dashed back-edge)

export type Project = {
  id: string;
  floor: string;
  title: string;
  kicker: string;
  tagline: string;
  /** the line under the title in the spiral, and two sentences on what it is */
  hook: string;
  blurb: string;
  color: string;
  image: string;
  imageNote: string;
  context: string;
  problem: string;
  solution: string[];
  arch: { nodes: Node[]; edges: Edge[] };
  system: Record<(typeof SYSTEM_KEYS)[number], string>;
  results: { k: string; v: string }[];
  stack: string[];
  github: string;
  live?: { label: string; href: string }[];
  note?: string;
  /** a second image for the hero cylinder / let's-build mosaic, so the runway card isn't repeated */
  alt?: string;
};

/** One-line bridges that connect each project to the one before it. */
export const BRIDGES: Record<string, string> = {
  forge: "It started at C-DAC with one question: can a machine prove a video is fake, and show its reasoning?",
  netraai: "Then the same question in a clinic: can a screening model earn a rural doctor's trust?",
  atlas: "From people to physics: reconstructing the sky from scattered satellite signals.",
  flint: "Same instinct, pointed at software: when a test fails, find the experiment that explains why.",
  pulse: "From failing tests to a game server: keeping state fresh when the network isn't.",
  aneye: "Back to the eye, wider this time: what can a model honestly read from one photograph?",
  ashaconnect: "Clinics need the people in the field too, so the next build talks back.",
  digidarshan: "And crowds: seeing the rush at a temple before it forms.",
  hackpath: "A tool for the start of every project: choosing which problem to build at all.",
  wematch: "Recommendations share the same flaw as models: understanding isn't enforcing.",
};

const GH = "https://github.com/Ashish-Ranjan11/";

export const PROJECTS: Project[] = [
  {
    id: "forge",
    floor: "#2f3cff",
    title: "F.O.R.G.E.",
    kicker: "deepfake forensics · C-DAC (MeitY)",
    tagline: "Detect. Explain. Authenticate.",
    hook: "Not whether it is fake. Why.",
    blurb: "F.O.R.G.E. reads a passage of text, a photograph or a voice recording and shows an investigator exactly where it stops being believable.",
    color: "#ff8a72",
    image: "/work/forge.jpg",
    imageNote: "Interface illustration of the text, image and audio modules",
    context: "I built F.O.R.G.E. end to end during my AI Research & Development internship at C-DAC, Centre in NorthEast, from May to July 2026, for India's National Cyber Crime Reporting Portal. The name stands for Forensic Observation and Recognition Gateway for Emerging Generative Exploits. It treats every file as evidence first and as a prediction problem second.",
    problem:
      "A complaint now arrives with a paragraph nobody wrote, a face that never existed or a voice cloned from a few seconds of audio. An investigator can't act on the word \"fake\". They need the sentence, the patch of skin or the half second of sound that gave it away, and proof that the file hasn't changed since it was handed in.",
    solution: [
      "One upload, routed by media type to dedicated text, image, audio and video pipelines.",
      "Every verdict carries its reasons: sentence-level SHAP, Grad-CAM heatmaps, and acoustic-parameter contributions.",
      "Evidence is hashed on ingest and the whole investigation is exported as a forensic PDF report.",
    ],
    arch: {
      nodes: [
        { id: "up", label: "Evidence upload", sub: "txt · docx · pdf · img · audio · video", lane: 0, row: 1 },
        { id: "hash", label: "Integrity + OCR", sub: "SHA-256 · metadata", lane: 1, row: 0 },
        { id: "route", label: "Media router", sub: "FastAPI services", lane: 1, row: 2 },
        { id: "t", label: "Text", sub: "stylometry · TF-IDF · SBERT", lane: 2, row: 0 },
        { id: "i", label: "Image", sub: "EfficientNetB0 + RF", lane: 2, row: 1 },
        { id: "a", label: "Audio", sub: "LFCC → CNN-BiLSTM", lane: 2, row: 2 },
        { id: "v", label: "Video", sub: "RetinaFace · in development", lane: 2, row: 3 },
        { id: "x", label: "Explainability", sub: "SHAP · Grad-CAM · 27 params", lane: 3, row: 1 },
        { id: "r", label: "Forensic report", sub: "PDF · evidence trail", lane: 4, row: 1 },
        { id: "c", label: "Investigator console", sub: "React", lane: 4, row: 2 },
      ],
      edges: [["up", "hash"], ["up", "route"], ["hash", "route"], ["route", "t"], ["route", "i"], ["route", "a"], ["route", "v"], ["t", "x"], ["i", "x"], ["a", "x"], ["v", "x"], ["x", "r"], ["x", "c"]],
    },
    system: {
      Data: "Text (TXT, DOCX, PDF or pasted), images with OCR and metadata, speech audio, and video, which is in development.",
      Models: "Stylometric, TF-IDF, n-gram and Sentence-BERT features for text; EfficientNetB0 features with a Random Forest head for images; LFCC into a CNN + BiLSTM hybrid for audio.",
      Backend: "FastAPI inference services organised as routes, services, models and an XAI layer, containerised with Docker.",
      Interface: "React investigation console (Framer Motion, GSAP); reports rendered with html2canvas and jsPDF.",
      Reliability: "SHA-256 hashing on ingest so evidence can be re-verified; no verdict without an explanation an investigator can check.",
    },
    results: [
      { k: "accuracy", v: "95%+" },
      { k: "cross-dataset", v: "60K+ media" },
      { k: "modalities", v: "4" },
      { k: "acoustic params", v: "27" },
    ],
    stack: ["Python", "FastAPI", "PyTorch", "TensorFlow", "SBERT", "SHAP", "OpenCV", "Librosa", "RetinaFace", "React", "Docker"],
    github: GH + "F.O.R.G.E",
  },
  {
    id: "netraai",
    floor: "#0f8f6a",
    title: "NetraAI",
    kicker: "DR screening · MATLAB digital twin",
    tagline: "A prediction is not enough.",
    hook: "A prediction is not enough.",
    blurb: "Before NetraAI grades a retina, it asks whether the photo can be trusted, whether the damage it sees supports the grade, and where the patient should go next.",
    color: "#6fe0b8",
    image: "/work/netraai.jpg",
    imageNote: "Live site · netraai-two.vercel.app",
    context: "NetraAI screens for diabetic retinopathy in places where the nearest eye specialist may be a day's travel away. It is built on my ANEYE research and paired with a MATLAB digital twin of an entire district, so the medical question and the logistics question get answered together.",
    problem:
      "Diabetic retinopathy steals sight slowly and preventably. Most screening models turn a picture into a grade and stop there, even when the picture is blurred or the evidence disagrees with the answer. And almost nobody checks whether a rural district has the cameras, bandwidth and doctors to follow through.",
    solution: [
      "Global context and local evidence are inferred independently, then compared: a whole-retina grader and a high-resolution lesion branch.",
      "TRACE-DR turns explainability into a gate: quality, pathology concordance and explanation integrity decide whether to route, review or refer.",
      "A Simulink / SimEvents digital twin runs 147 district scenarios to prove the workflow survives real cameras, bandwidth and recaptures.",
    ],
    arch: {
      nodes: [
        { id: "f", label: "Fundus image", sub: "rural camera", lane: 0, row: 1 },
        { id: "q", label: "Quality gate", sub: "focus · light · FOV", lane: 1, row: 1 },
        { id: "rc", label: "Recapture", sub: "ungradeable", lane: 1, row: 3 },
        { id: "g", label: "Global retina", sub: "EfficientNet-B0 · ICDR · RDR", lane: 2, row: 0 },
        { id: "l", label: "Local tiles", sub: "512² · U-Net · MA HE EX SE", lane: 2, row: 2 },
        { id: "t", label: "TRACE-DR", sub: "P-Score · concordance · T-Score", lane: 3, row: 1 },
        { id: "rt", label: "Routine", sub: "80.11%", lane: 4, row: 0 },
        { id: "hr", label: "Human review", sub: "9.94%", lane: 4, row: 1 },
        { id: "op", label: "Ophthalmology", sub: "9.95%", lane: 4, row: 2 },
        { id: "dt", label: "Digital twin", sub: "Simulink · SimEvents", lane: 4, row: 3 },
      ],
      edges: [["f", "q"], ["q", "rc", "ungradeable"], ["q", "g"], ["q", "l"], ["g", "t", "Grad-CAM"], ["l", "t", "lesions"], ["t", "rt"], ["t", "hr"], ["t", "op"], ["t", "dt", "routing contract"]],
    },
    system: {
      Data: "APTOS 2019 for global grading, IDRiD for lesion-level evidence; the twin uses a 100,000-screenings-a-year district profile.",
      Models: "EfficientNet-B0 for ICDR 0–4 and referable-DR probability; U-Net with an EfficientNet-B0 encoder for MA, HE, EX and SE on 512×512 tiles; Grad-CAM; anatomy for disc, fovea and vessels.",
      Backend: "FastAPI orchestrates independent quality, grading, lesion, anatomy and XAI engines, then hands their outputs to TRACE-DR. MATLAB R2026a Simulink / SimEvents for the district model.",
      Interface: "React + Vite clinical workstation (acquire → quality → global → local → anatomy → explain → TRACE-DR → decision → report). Deployed on Vercel.",
      Reliability: "Fail-closed quality gate, an explicit defer state, a locked referral threshold, and a twin that came back STABLE across all 147 scenarios.",
    },
    results: [
      { k: "referable-DR sensitivity", v: "95.97%" },
      { k: "ICDR 5-class accuracy", v: "83.77%" },
      { k: "IDRiD macro Dice", v: "0.5699" },
      { k: "twin scenarios", v: "147" },
    ],
    stack: ["PyTorch", "EfficientNet", "U-Net", "Grad-CAM", "FastAPI", "React", "MATLAB", "Simulink", "SimEvents"],
    github: GH + "ANEYE",
    live: [
      { label: "Live site", href: "https://netraai-two.vercel.app" },
      { label: "Digital twin", href: "https://netraai-two.vercel.app/digital-twin" },
      { label: "Demo video", href: "https://youtu.be/jr4Tkohdplc" },
    ],
    note: "Screening support, not autonomous diagnosis. Development results from a research prototype.",
  },
  {
    id: "atlas",
    floor: "#6a2cff",
    title: "ATLAS",
    kicker: "scientific ML · ionosphere",
    tagline: "Continuous fields from scattered signals.",
    hook: "Drawing the sky between satellites.",
    blurb: "Navigation satellites only sample the ionosphere where their signals happen to pass. ATLAS fills in the rest, and marks the places where it is guessing.",
    color: "#9db9ff",
    image: "/work/atlas.jpg",
    imageNote: "Actual reconstruction · 10 Oct 2024, 12:00 UTC · 3,500 observations",
    context: "ATLAS is my independent research project. It rebuilds the electron content of the ionosphere from sparse, uneven GNSS readings. I compared geostatistics, neural fields and graph networks on real archived data, and the careful classical method won. The write-up says so.",
    problem:
      "Every satellite signal bends a little on its way down, and that delay can only be measured where a satellite and a receiver line up. The result is a map that is crowded over some countries and blank over oceans. Filling the blanks is easy. Knowing how far to believe them is the hard part.",
    solution: [
      "Compared geostatistics, neural fields (MLP / SIREN) and graph neural fields on real archived GNSS data.",
      "The winner: a regularised spherical trend plus calibrated local residual Kriging. Graph fusion is reported as the minor extension it is.",
      "Empirical, distance-conditioned prediction intervals show where the map can and can't be trusted.",
    ],
    arch: {
      nodes: [
        { id: "o", label: "GNSS LOS TEC", sub: "MIT Madrigal archive", lane: 0, row: 1 },
        { id: "qf", label: "Quality filter", sub: "350 km shell · pierce points", lane: 1, row: 0 },
        { id: "sp", label: "Context / targets", sub: "withheld for evaluation", lane: 1, row: 2 },
        { id: "bg", label: "Spherical trend", sub: "regularised · solar-relative", lane: 2, row: 0 },
        { id: "k", label: "Residual Kriging", sub: "calibrated", lane: 2, row: 1 },
        { id: "gf", label: "Graph fusion", sub: "optional extension", lane: 2, row: 2 },
        { id: "est", label: "VTEC estimate", lane: 3, row: 0 },
        { id: "pi", label: "Prediction intervals", sub: "distance-conditioned", lane: 3, row: 2 },
        { id: "map", label: "Global map", sub: "+ diagnostics", lane: 4, row: 0 },
        { id: "ex", label: "Explorer", sub: "15 recorded snapshots", lane: 4, row: 2 },
      ],
      edges: [["o", "qf"], ["o", "sp"], ["qf", "bg"], ["sp", "k"], ["bg", "k", "residual"], ["k", "est"], ["gf", "est"], ["est", "pi"], ["est", "map"], ["pi", "ex"]],
    },
    system: {
      Data: "MIT Haystack Madrigal GNSS TEC (instrument 8000, kindat 3505), JPL IONEX maps, IGS-inspired sampling, and Copernicus DEM for terrain experiments.",
      Models: "Degree-two spherical trend on unit-sphere, solar-relative coordinates plus calibrated residual Kriging; MLP, SIREN and graph neural fields as baselines.",
      Backend: "Reproducible Python research pipeline: trained on 10 May 2024, developed on 11 May, then frozen and evaluated on four held-out dates.",
      Interface: "Interactive preview explorer with 15 archived reconstruction snapshots and selectable scientific layers.",
      Reliability: "At 3,500 observations the nominal 95% distance-conditioned interval reached 95.0% coverage; regional limits are stated openly.",
    },
    results: [
      { k: "RMSE vs Kriging", v: "−16.6%" },
      { k: "@ 3,500 obs", v: "2.430 TECU" },
      { k: "held-out cases", v: "83" },
      { k: "95% interval coverage", v: "95.0%" },
    ],
    stack: ["Python", "NumPy", "PyTorch", "GNNs", "Kriging", "SIREN"],
    github: GH + "ATLAS-NeuralTerrain",
    note: "Experimental research prototype, not an operational space-weather service.",
  },
  {
    id: "flint",
    floor: "#b8561f",
    title: "FLINT",
    kicker: "experiment-driven failure diagnosis",
    tagline: "Don't rerun the test. Run the experiment.",
    hook: "Don't rerun it. Interrogate it.",
    blurb: "When a test fails once and then passes, FLINT doesn't press retry. It lists the suspects, picks the most telling experiment and keeps going until one explanation holds.",
    color: "#ffb35e",
    image: "/work/flint.jpg",
    imageNote: "Real local run · interaction case, 6 of 16 units",
    context: "FLINT is a research prototype of an agent that diagnoses flaky tests like a careful scientist. It holds several explanations at once, spends a small budget on the experiment that will separate them best, and is allowed to say it doesn't know.",
    problem:
      "The build goes red. Someone hits rerun, it goes green, and everyone moves on. Whatever caused it is still in there: leaked state, test order, the environment, or two of them together. Retrying proves the test is unreliable. It never says why.",
    solution: [
      "Competing explanations are explicit hypotheses (order, environment, interaction, persistent, stable, plus an unmodelled fallback) with beliefs over them.",
      "Each step picks the affordable experiment with the highest expected information gain per unit of test execution.",
      "Experiments run in fresh pytest processes; Bayesian updates move the beliefs until one explanation is supported or the agent abstains as inconclusive.",
    ],
    arch: {
      nodes: [
        { id: "t", label: "Failing test", sub: "target + context", lane: 0, row: 1 },
        { id: "h", label: "Hypotheses", sub: "uniform priors", lane: 1, row: 0 },
        { id: "a", label: "Affordable experiments", sub: "budget filter", lane: 1, row: 2 },
        { id: "e", label: "EIG / cost", sub: "greedy one-step", lane: 2, row: 1 },
        { id: "x", label: "Executor", sub: "fresh pytest process", lane: 3, row: 0 },
        { id: "b", label: "Bayesian update", sub: "posterior beliefs", lane: 3, row: 2 },
        { id: "d", label: "Diagnosis", sub: "or INCONCLUSIVE", lane: 4, row: 0 },
        { id: "j", label: "Evidence trail", sub: "JSON report", lane: 4, row: 2 },
      ],
      edges: [["t", "h"], ["t", "a"], ["h", "e"], ["a", "e"], ["e", "x", "run"], ["x", "b", "PASS / FAIL"], ["b", "e", "next", true], ["b", "d"], ["b", "j"]],
    },
    system: {
      Data: "Five controlled pytest mechanisms plus a shared-state replay benchmark; a simulator adds two out-of-model mechanisms and clean, noisy and severe noise profiles.",
      Models: "Discrete Bayesian belief updates over six hypotheses; expected information gain per execution unit as the decision policy.",
      Backend: "Python package with a replay engine, an experiment executor that parses JUnit XML, and a budget controller with early stopping.",
      Interface: "Command-line agent and replay tools; every investigation writes a structured JSON evidence trail.",
      Reliability: "Stops only past a 0.90 posterior across two distinct contexts, otherwise abstains; errors and timeouts spend budget but never count as evidence.",
    },
    results: [
      { k: "controlled cases diagnosed", v: "5 / 5" },
      { k: "units used of 80", v: "25" },
      { k: "tests passing", v: "12" },
      { k: "simulated investigations", v: "25,200" },
    ],
    stack: ["Python", "pytest", "Bayesian inference", "Information gain", "JUnit XML"],
    github: GH + "FLINT",
    note: "Research prototype. Results are from deliberately constructed local benchmarks, not real CI accuracy.",
  },
  {
    id: "pulse",
    floor: "#0b6fd6",
    title: "PULSE",
    kicker: "ML netcode · multiplayer",
    tagline: "Fresh state, half the bandwidth.",
    hook: "Send less. Know sooner.",
    blurb: "PULSE learns when each player needs an update and when sending one would only clog the line. In testing it used half the bandwidth and the game state arrived fresher.",
    color: "#62dfe8",
    image: "/work/pulse.jpg",
    imageNote: "Actual network observatory · bot run 20261213_234028",
    context: "PULSE stands for Predictive Update Latency Scheduling Engine. It is a piece of multiplayer netcode that chooses its own pace for every client, trained on 69,000 what-if examples of what would have happened had it sent more, or less.",
    problem:
      "Most game servers talk at a fixed rate, whatever the network is doing. On a bad connection that is the worst thing they can do: updates pile up in a queue, and players end up shooting at where someone used to be.",
    solution: [
      "A per-client scheduler chooses a snapshot rate (15–90 Hz) from delayed receiver telemetry.",
      "Counterfactual learning: the simulator forks candidate actions, learns their 500 ms outcomes, and native LightGBM models score the options.",
      "Compact snapshots, local prediction and remote interpolation, measured over real UDP with synthetic impairments.",
    ],
    arch: {
      nodes: [
        { id: "w", label: "Authoritative world", sub: "180 Hz", lane: 0, row: 1 },
        { id: "e", label: "Snapshot encoder", sub: "256 → 35 B payload", lane: 1, row: 1 },
        { id: "ml", label: "LightGBM controller", sub: "counterfactual-trained", lane: 2, row: 2 },
        { id: "s", label: "Per-client scheduler", sub: "15–90 Hz", lane: 3, row: 1 },
        { id: "u", label: "UDP + impairments", sub: "loss · delay · collapse", lane: 4, row: 0 },
        { id: "c", label: "Game clients", sub: "prediction · interpolation", lane: 4, row: 1 },
        { id: "obs", label: "Observatory", sub: "browser", lane: 4, row: 2 },
      ],
      edges: [["w", "e"], ["e", "s"], ["ml", "s", "rate"], ["s", "u"], ["u", "c"], ["c", "obs"], ["c", "ml", "telemetry", true]],
    },
    system: {
      Data: "Stage 6G: 69,000 counterfactual examples, 18 causal features, 100 training sessions and five wire sizes.",
      Models: "Native LightGBM (240 boosting iterations) scoring candidate snapshot rates; rule and fixed-rate controllers as baselines.",
      Backend: "Authoritative 180 Hz world, binary UDP transport and an impairment queue for loss, delay, jitter and capacity collapse.",
      Interface: "Playable arena (WASD) and a live browser observatory showing AoI, bandwidth and controller decisions.",
      Reliability: "Paired seeds across controllers; limitations (local UDP, no shared bottleneck yet) are documented alongside the results.",
    },
    results: [
      { k: "mean AoI", v: "156 → 93 ms" },
      { k: "P95 AoI", v: "932 → 294 ms" },
      { k: "bandwidth", v: "136 → 68 kbps" },
      { k: "queue drops", v: "49 → 0" },
    ],
    stack: ["Python", "LightGBM", "UDP", "NumPy"],
    github: GH + "PULSE",
    note: "Measured development results on local UDP with synthetic impairments, not Internet latency.",
  },
  {
    id: "aneye",
    floor: "#3f6b00",
    title: "ANEYE",
    kicker: "retinal research platform · multi-disease",
    tagline: "Eight diseases. One photograph.",
    hook: "What one photograph can honestly say.",
    blurb: "One picture of the back of the eye can carry signs of glaucoma, cataract, diabetes or high blood pressure. ANEYE is the research platform I built to read them.",
    color: "#ffa3b4",
    image: "/work/aneye.jpg",
    imageNote: "ODIR-5K fundus and the model's actual confusion matrix",
    context: "ANEYE is the groundwork beneath NetraAI: classification across eight categories, image quality, retinal anatomy and explanations, built as pieces other projects can reuse. It draws on three public datasets taken with very different cameras.",
    problem:
      "Eye datasets are small, lopsided and shot on different machines. A model that looks brilliant on one clinic's photographs can quietly fall apart on the next, and rare diseases disappear into the average unless someone makes them count.",
    solution: [
      "Domain handling first: a CycleGAN stage translates fundus images across camera and illumination styles, alongside CLAHE and photometric augmentation.",
      "An EfficientNet-B0 backbone trained as an eight-class classifier with inverse-frequency class weights, so rare diseases still count.",
      "Calibrated operating points and a disease-information layer turn raw logits into something a clinician can read.",
    ],
    arch: {
      nodes: [
        { id: "od", label: "ODIR-5K fundus", sub: "left + right eye", lane: 0, row: 0 },
        { id: "ext", label: "Other cameras", sub: "APTOS · IDRiD", lane: 0, row: 2 },
        { id: "sp", label: "Splitter", sub: "stratified · metadata", lane: 1, row: 0 },
        { id: "cg", label: "CycleGAN", sub: "cross-camera translation", lane: 1, row: 2 },
        { id: "aug", label: "Augmentation", sub: "CLAHE · rotate · noise", lane: 2, row: 0 },
        { id: "en", label: "EfficientNet-B0", sub: "8 classes · weighted CE", lane: 2, row: 1 },
        { id: "cal", label: "Calibration", sub: "operating points", lane: 3, row: 1 },
        { id: "pr", label: "Predictor", sub: "+ disease info", lane: 4, row: 0 },
        { id: "ws", label: "Workstation", sub: "FastAPI · React", lane: 4, row: 2 },
      ],
      edges: [["od", "sp"], ["ext", "cg"], ["cg", "aug", "style-mapped"], ["sp", "aug"], ["aug", "en"], ["en", "cal"], ["cal", "pr"], ["pr", "ws"]],
    },
    system: {
      Data: "ODIR-5K (Normal, Diabetic Retinopathy, Glaucoma, Cataract, AMD, Hypertensive Retinopathy, Myopia, Other) with APTOS 2019 and IDRiD for cross-camera work.",
      Models: "EfficientNet-B0 (timm) fine-tuned for eight classes; CycleGAN for unpaired style translation between fundus domains; class-weighted cross-entropy.",
      Backend: "Modular Python package: datasets, preprocessing, training, evaluation, inference (preprocess → predictor → postprocess) behind FastAPI.",
      Interface: "React + Vite clinical workstation shared with NetraAI.",
      Reliability: "Stratified splits, a held-out confusion matrix per class, and locked operating points instead of a single argmax.",
    },
    results: [
      { k: "accuracy", v: "90%+" },
      { k: "retinal images", v: "40K+" },
      { k: "disease classes", v: "8" },
      { k: "datasets", v: "3" },
    ],
    stack: ["PyTorch", "timm", "EfficientNet", "CycleGAN", "Albumentations", "OpenCV", "FastAPI", "React"],
    github: GH + "ANEYE",
    note: "Research platform. Multi-disease results are development results on held-out splits.",
  },
  {
    id: "ashaconnect",
    floor: "#ff5b1f",
    title: "ASHACONNECT",
    kicker: "voice-first health operations",
    tagline: "Less time on registers. More time for people.",
    hook: "Less paperwork. More people.",
    blurb: "India's ASHA workers carry village healthcare on foot, and then carry the registers home. ASHACONNECT lets them simply say what happened, in the language they think in.",
    color: "#ffc765",
    image: "/work/ashaconnect.jpg",
    imageNote: "Interface illustration of the staff workspace and voice dock",
    context: "ASHACONNECT is a voice-first workspace for Accredited Social Health Activists, the women who link villages to the public health system. A worker speaks in Hindi, Hinglish, English or Nepali. The assistant finds the right person, does the work and says it is done only once it really is.",
    problem:
      "A single day can mean a pregnancy check, three vaccinations, a follow-up and a report, each in its own paper register. The same name gets written five times. What slips through is never the paperwork. It is the visit somebody was waiting for.",
    solution: [
      "ASHA AI, a live voice agent: workers speak in Hindi, Hinglish, English or Nepali, and it carries out real, authenticated actions on the records.",
      "An allow-listed action gateway: the agent can only call declared tools, resolves spoken names against the database, and asks when a match is ambiguous.",
      "Care automation scans appointments, immunisations and pregnancies every hour, queues reminders and generates PDF reports.",
    ],
    arch: {
      nodes: [
        { id: "m", label: "ASHA worker", sub: "voice · 4 languages", lane: 0, row: 0 },
        { id: "ws", label: "Staff workspace", sub: "React + Vite", lane: 0, row: 2 },
        { id: "vs", label: "Voice service", sub: "FastAPI · WebSocket · PCM", lane: 1, row: 0 },
        { id: "gl", label: "Gemini Live", sub: "native audio · function calls", lane: 2, row: 0 },
        { id: "gw", label: "Action gateway", sub: "allow-list · name resolution", lane: 3, row: 0 },
        { id: "api", label: "AWAMS API", sub: "JWT · RBAC · audit", lane: 3, row: 2 },
        { id: "db", label: "Health records", sub: "SQLAlchemy", lane: 4, row: 1 },
        { id: "ca", label: "Care automation", sub: "hourly scan · PDF", lane: 4, row: 2 },
      ],
      edges: [["m", "vs"], ["vs", "gl"], ["gl", "gw", "tool call"], ["gw", "api"], ["ws", "api", "REST"], ["api", "db"], ["api", "ca"]],
    },
    system: {
      Data: "Beneficiaries, pregnancies, immunisations and appointments through the SQLAlchemy ORM (SQLite by default, configurable database URL).",
      Models: "Gemini Live native audio with function calling; normalised name matching grounds spoken names in real records.",
      Backend: "Three independently runnable layers: voice service, healthcare API and staff workspace. FastAPI, Pydantic, HTTPX, an in-process hourly scheduler and ReportLab PDFs.",
      Interface: "React 18 + Vite staff workspace with a voice dock that shows transcripts, session state and operation receipts.",
      Reliability: "The socket validates the staff token; destructive actions need confirmation; the agent can't claim success before the API confirms; every action is audit-logged.",
    },
    results: [
      { k: "languages", v: "4" },
      { k: "voice workflows", v: "6" },
      { k: "reminder scan", v: "hourly" },
      { k: "access", v: "RBAC" },
    ],
    stack: ["Gemini Live", "Google GenAI SDK", "FastAPI", "WebSockets", "Web Audio", "React", "SQLAlchemy", "JWT", "ReportLab"],
    github: GH + "ASHACONNECT",
  },
  {
    id: "digidarshan",
    floor: "#c48a00",
    title: "Digi-Darshan",
    kicker: "real-time crowd intelligence",
    tagline: "Predict the crowd before it forms.",
    hook: "See the rush before it gathers.",
    blurb: "At a temple on a festival morning, a crowd becomes dangerous long before it looks dangerous. Digi-Darshan forecasts the build-up while there is still time to spread it out.",
    color: "#ffcf7a",
    image: "/work/digidarshan.jpg",
    imageNote: "Interface illustration of the command centre",
    context: "Digi-Darshan gives pilgrims a calm way to book a time, gives temples a clear view of who is coming, and gives the command centre an early warning. One system, with three very different people looking at it.",
    problem:
      "Pilgrimage sites are run on experience and loudspeakers. By the time a gate is visibly packed, the people who made it so are already on the road, and nobody has one view of what is about to arrive.",
    solution: [
      "A crowd engine estimates congestion and forecasts build-up from historical and live data.",
      "Smart slot booking validates capacity so visitors are spread across the day.",
      "A command centre with live analytics, AI recommendations and emergency controls.",
    ],
    arch: {
      nodes: [
        { id: "pp", label: "Pilgrim portal", lane: 0, row: 0 },
        { id: "ad", label: "Temple admin", lane: 0, row: 1 },
        { id: "occ", label: "Live occupancy", sub: "visitor tracking", lane: 0, row: 2 },
        { id: "fe", label: "Next.js frontend", lane: 1, row: 0 },
        { id: "be", label: "FastAPI backend", sub: "JWT · roles", lane: 1, row: 2 },
        { id: "pr", label: "Prediction engine", sub: "forecasting", lane: 2, row: 1 },
        { id: "an", label: "Analytics engine", sub: "trends · peaks", lane: 2, row: 2 },
        { id: "bk", label: "Booking engine", sub: "capacity validation", lane: 3, row: 0 },
        { id: "cc", label: "Command centre", sub: "alerts · controls", lane: 3, row: 2 },
        { id: "db", label: "PostgreSQL", lane: 4, row: 1 },
      ],
      edges: [["pp", "fe"], ["ad", "fe"], ["fe", "be"], ["occ", "be"], ["be", "pr"], ["be", "an"], ["pr", "bk"], ["pr", "cc"], ["an", "cc"], ["bk", "db"], ["cc", "db", "WebSockets"]],
    },
    system: {
      Data: "Temple capacity and schedules, bookings, live occupancy and historical visitor data in PostgreSQL.",
      Models: "Crowd prediction, risk estimation and statistical forecasting of peak inflow.",
      Backend: "FastAPI with crowd, analytics and booking engines; WebSocket updates; Docker.",
      Interface: "Next.js pilgrim portal, temple admin portal and a command-centre dashboard.",
      Reliability: "Capacity validation before any booking is confirmed, plus JWT auth with role separation.",
    },
    results: [
      { k: "portals", v: "3" },
      { k: "engines", v: "3" },
      { k: "updates", v: "live" },
    ],
    stack: ["Next.js", "FastAPI", "PostgreSQL", "WebSockets", "Docker"],
    github: GH + "Digi_Darshan",
  },
  {
    id: "hackpath",
    floor: "#d9481b",
    title: "HackPath AI",
    kicker: "hackathon decision intelligence",
    tagline: "Find the problem you can actually ship.",
    hook: "Pick the fight you can win.",
    blurb: "Smart India Hackathon 2026 offered 226 problem statements. HackPath AI reads your team's real skills and tells you which ones you could finish, with the reasoning in plain sight.",
    color: "#ff9a72",
    image: "/work/hackpath.jpg",
    imageNote: "Running locally · Discover view, 226 SIH 2026 statements ranked",
    context: "HackPath AI came out of watching teams spend their best hours choosing. It keeps what you know apart from what you wish you knew, scores every statement with a formula you can read, and hands you a dossier on the ones worth your weekend.",
    problem:
      "Teams scroll through hundreds of statements and pick the one that sounds exciting. Halfway through the night they find out it needed hardware nobody owns. The choice decided the result before the first line of code.",
    solution: [
      "Team DNA: each member's role, level, skills and interests, kept separate so an interest never becomes a fake skill.",
      "A transparent, deterministic ranker scores all 226 statements on skill coverage, feasibility and a beginner signal, and returns the gaps.",
      "A dossier per statement: crux, MVP scope, hidden requirements, architecture, risks and data direction; plus resume and GitHub skill extraction APIs.",
    ],
    arch: {
      nodes: [
        { id: "team", label: "Team DNA", sub: "roles · levels · skills", lane: 0, row: 0 },
        { id: "cat", label: "SIH 2026 catalogue", sub: "226 statements · JSON", lane: 0, row: 1 },
        { id: "cv", label: "Resume / GitHub", sub: "PDF · DOCX · repos", lane: 0, row: 2 },
        { id: "fe", label: "React + Vite", sub: "discover · team · dossier", lane: 1, row: 0 },
        { id: "api", label: "FastAPI", sub: "REST · Uvicorn", lane: 1, row: 1 },
        { id: "ex", label: "Skill extraction", sub: "PyPDF2 · docx · GitHub API", lane: 2, row: 2 },
        { id: "rk", label: "Ranker", sub: "52 / 33 / 15 weights", lane: 2, row: 1 },
        { id: "gap", label: "Fit + gaps", sub: "covered · missing", lane: 3, row: 1 },
        { id: "dos", label: "Problem dossier", sub: "MVP · risks · architecture", lane: 4, row: 0 },
        { id: "list", label: "Ranked discovery", sub: "searchable", lane: 4, row: 1 },
      ],
      edges: [["team", "fe"], ["fe", "api", "REST"], ["cat", "rk"], ["api", "rk"], ["cv", "ex"], ["ex", "api", "skill signals"], ["rk", "gap"], ["gap", "list"], ["gap", "dos"]],
    },
    system: {
      Data: "The full SIH 2026 catalogue (226 statements: 172 software, 54 hardware) with identifiers, themes, organisations and HackPath-derived requirements.",
      Models: "A deliberately transparent scorer instead of a black box: Fit = 0.52 × skill coverage + 0.33 × feasibility + 0.15 × beginner signal.",
      Backend: "FastAPI + Uvicorn with search, recommendation, resume-extraction and GitHub-analysis endpoints; PostgreSQL + SQLAlchemy ready via Docker Compose.",
      Interface: "React + Vite workspace: Discover, Team DNA, Build room and Pitch lab, with an hours-available slider that re-ranks everything.",
      Reliability: "Every score is explainable down to matched and missing requirements; derived requirements are labelled as interpretations, not official SIH text.",
    },
    results: [
      { k: "statements ranked", v: "226" },
      { k: "software / hardware", v: "172 / 54" },
      { k: "API endpoints", v: "6" },
      { k: "scoring", v: "explainable" },
    ],
    stack: ["Python", "FastAPI", "React", "Vite", "PyPDF2", "python-docx", "GitHub API", "PostgreSQL", "Docker"],
    github: GH + "HACKPATH_AI",
    note: "Local prototype. Fit scores are heuristic estimates, not predictions of hackathon success.",
  },
  {
    id: "wematch",
    floor: "#ff3d9a",
    title: "WEMATCH",
    kicker: "recommendation reliability",
    tagline: "Job matches, backed by evidence.",
    hook: "It remembers what you said no to.",
    blurb: "Job agents are good at finding roles and bad at listening. WEMATCH sits between the agent and you, and decides what deserves to be sent, checked, left out or never shown again.",
    color: "#ffb796",
    image: "/work/wematch.jpg",
    imageNote: "Live site · wematch-3cpm.onrender.com",
    context: "WEMATCH began with my own internship search. Roles I had turned down kept coming back, and a missing stipend was treated as good news. So I built the layer that was missing: not another job agent, but a memory and a set of rules for the ones that already exist.",
    problem:
      "Finding jobs is a solved problem. Respecting an answer isn't. If a listing leaves out the salary, the honest reply is \"ask\", not \"looks great\". And once someone says never again, it should stay never, even when the same job returns under a different title.",
    solution: [
      "Approved conversational preferences become persistent, versioned policies. An LLM may propose; only approval writes.",
      "A deterministic reliability gate decides send, verify, exclude or suppress for every pick, with linked evidence.",
      "Vacancy identity is tracked across aliases, listings are versioned over time, and stale evidence is invalidated.",
    ],
    arch: {
      nodes: [
        { id: "c", label: "Candidate chat", sub: "intent · feedback", lane: 0, row: 0 },
        { id: "ev", label: "Listing evidence", sub: "reviewed captures", lane: 0, row: 1 },
        { id: "h", label: "Host ranking", sub: "order preserved", lane: 0, row: 2 },
        { id: "p", label: "Interpretation", sub: "parser · Qwen2.5-3B", lane: 1, row: 0 },
        { id: "reg", label: "Versioned registry", sub: "canonical vacancy", lane: 1, row: 1 },
        { id: "led", label: "Policy ledger", sub: "approved · SQLite", lane: 2, row: 0 },
        { id: "facts", label: "Structured facts", sub: "conflicts preserved", lane: 2, row: 1 },
        { id: "g", label: "Reliability gate", sub: "deterministic", lane: 3, row: 1 },
        { id: "out", label: "send · verify", sub: "exclude · suppress", lane: 4, row: 0 },
        { id: "au", label: "Audit + advice", sub: "evidence-linked", lane: 4, row: 2 },
      ],
      edges: [["c", "p"], ["p", "led", "approval"], ["ev", "reg"], ["reg", "facts"], ["led", "g"], ["facts", "g"], ["h", "g"], ["g", "out"], ["g", "au"]],
    },
    system: {
      Data: "Recorded candidate conversations and reviewed posting captures; versioned listings with change detection and a review inbox.",
      Models: "Lexical baseline (0.55 × cosine + 0.45 × required-skill overlap); local Qwen2.5-3B and MiniLM experiments for interpretation.",
      Backend: "FastAPI + Pydantic deterministic policy engine with a SQLite policy and feedback ledger.",
      Interface: "Public demo with decision replay and a case study of seven recorded scenarios.",
      Reliability: "Language understanding is separated from enforcement; missing mandatory evidence routes to verify, never send.",
    },
    results: [
      { k: "automated tests", v: "220" },
      { k: "valid LLM outputs", v: "16 → 23 / 24" },
      { k: "exact semantic cases", v: "4 → 13 / 24" },
      { k: "false eligibility (stress)", v: "4 → 0" },
    ],
    stack: ["Python", "FastAPI", "Pydantic", "SQLite", "Qwen2.5", "MiniLM"],
    github: GH + "WEMATCH",
    live: [
      { label: "Live demo", href: "https://wematch-3cpm.onrender.com" },
      { label: "Case study", href: "https://wematch-3cpm.onrender.com/case-study" },
    ],
    note: "Synthetic, developer-reported evaluations. Independent prototype.",
  },
];

export const STACK: { key: string; label: string }[] = [
  { key: "python", label: "Python" }, { key: "cplusplus", label: "C++" }, { key: "javascript", label: "JavaScript" },
  { key: "typescript", label: "TypeScript" }, { key: "pytorch", label: "PyTorch" }, { key: "tensorflow", label: "TensorFlow" },
  { key: "huggingface", label: "Transformers" }, { key: "scikitlearn", label: "scikit-learn" }, { key: "opencv", label: "OpenCV" },
  { key: "ultralytics", label: "YOLO" }, { key: "langchain", label: "LangChain" }, { key: "langgraph", label: "LangGraph" },
  { key: "googlegemini", label: "Gemini" }, { key: "fastapi", label: "FastAPI" }, { key: "flask", label: "Flask" },
  { key: "nodedotjs", label: "Node.js" }, { key: "socketdotio", label: "WebSockets" }, { key: "jsonwebtokens", label: "JWT" },
  { key: "react", label: "React" }, { key: "nextdotjs", label: "Next.js" }, { key: "tailwindcss", label: "Tailwind" },
  { key: "figma", label: "Figma" }, { key: "postgresql", label: "PostgreSQL" }, { key: "mongodb", label: "MongoDB" },
  { key: "sqlite", label: "SQLite" }, { key: "sqlalchemy", label: "SQLAlchemy" }, { key: "pandas", label: "Pandas" },
  { key: "numpy", label: "NumPy" }, { key: "docker", label: "Docker" }, { key: "git", label: "Git" },
  { key: "linux", label: "Linux" }, { key: "googlecolab", label: "Colab" },
];

export const CONTACT = {
  email: "ashishranjan1109@gmail.com",
  linkedin: "https://www.linkedin.com/in/ashish-ranjan-77a422371",
  github: "https://github.com/Ashish-Ranjan11",
  resume: "https://drive.google.com/file/d/1wo3kBGz4tzpnCVles0voBMvzBiOF29n-/view",
};
