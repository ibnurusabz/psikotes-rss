/**
 * KONFIGURASI BACKEND GOOGLE APPS SCRIPT
 * Kosongkan "" jika masih tahap uji coba UI (simulasi berhasil lokal).
 * Nanti tempelkan URL Web App GAS setelah di-deploy di Google Sheets masing-masing.
 */
const CONFIG = {
  DISC_GAS_URL: "https://script.google.com/macros/s/AKfycbzrkyNOfpbUW8PItsKJckYNggCCVkspxHl_zXkOxQO8ZQ1T-hacFcVnRlC_8gc9UcTI/exec",
  CFIT_GAS_URL: "https://script.google.com/macros/s/AKfycbyh6uRRArsAO16Nt7l7qYQc15-3WBL0vQp2yoCQLJjvE8PQFbKH1K8khy2xhk1mbFAD_g/exec",
};

// ==================== SAMPLE DATA SOAL DISC ====================
// Lengkapi hingga 24 nomor sesuai Google Form DISC Anda
const DISC_QUESTIONS = [
  {
    id: 1,
    options: [
      { key: "A", text: "Gampang bergaul, ramah, mudah setuju" },
      { key: "B", text: "Mempercayai, percaya pada orang lain" },
      { key: "C", text: "Petualang, suka mengambil risiko" },
      { key: "D", text: "Toleran, penuh rasa hormat" },
    ],
  },
  {
    id: 2,
    options: [
      { key: "A", text: "Lembut suara, pendiam" },
      { key: "B", text: "Optimistik, visioner" },
      { key: "C", text: "Pusat perhatian, suka bersosialisasi" },
      { key: "D", text: "Pendamai, membawa harmoni" },
    ],
  },
  {
    id: 3,
    options: [
      { key: "A", text: "Menyemangati orang lain" },
      { key: "B", text: "Berusaha sempurna, teliti" },
      { key: "C", text: "Bagian dari kelompok, loyal" },
      { key: "D", text: "Ingin membuat tujuan tercapai" },
    ],
  },
];

// ==================== STRUKTUR SUBTES CFIT 3B ====================
// Ganti `image` dengan path file gambar soal Anda di folder assets/cfit/
const CFIT_SUBTESTS = [
  {
    id: 1,
    title: "Subtes 1 — Series (Melengkapi Deret)",
    durationSec: 180, // 3 menit
    multiSelect: false,
    options: ["A", "B", "C", "D", "E", "F"],
    questions: [
      { id: 1, prompt: "Pilih gambar yang paling tepat untuk melengkapi deret berikut:", image: "RUSUHAT.jpeg" },
      { id: 2, prompt: "Pilih gambar yang paling tepat untuk melengkapi deret berikut:", image: "RUSUHAT.jpeg" },
    ],
  },
  {
    id: 2,
    title: "Subtes 2 — Classification (Pilih 2 Berbeda)",
    durationSec: 240, // 4 menit
    multiSelect: true, // Pilih tepat 2 jawaban
    options: ["A", "B", "C", "D", "E"],
    questions: [
      { id: 1, prompt: "Pilih DUA gambar yang berbeda dari kelompoknya:", image: "RUSUHAT.jpeg" },
    ],
  },
  {
    id: 3,
    title: "Subtes 3 — Matrices (Melengkapi Matriks)",
    durationSec: 180, // 3 menit
    multiSelect: false,
    options: ["A", "B", "C", "D", "E", "F"],
    questions: [
      { id: 1, prompt: "Pilih gambar yang tepat untuk mengisi kotak kosong:", image: "RUSUHAT.jpeg" },
    ],
  },
  {
    id: 4,
    title: "Subtes 4 — Conditions (Hubungan Titik)",
    durationSec: 150, // 2.5 menit
    multiSelect: false,
    options: ["A", "B", "C", "D", "E"],
    questions: [
      { id: 1, prompt: "Pilih gambar dengan kondisi penempatan titik yang sama:", image: "RUSUHAT.jpeg" },
    ],
  },
];

// ==================== STATE APLIKASI ====================
let state = {
  candidate: {},
  testType: "DISC",
  discIndex: 0,
  discAnswers: {}, // { 1: { most: 'A', least: 'B' } }
  cfitSubtestIdx: 0,
  cfitQIdx: 0,
  cfitAnswers: {}, // { '1-1': ['A'], '2-1': ['B','D'] }
  timerInterval: null,
  timeRemaining: 0,
};

// ==================== UTILITAS NAVIGASI ====================
function showScreen(id) {
  document.querySelectorAll("main > section").forEach((s) => s.classList.add("hidden"));
  document.getElementById(id).classList.remove("hidden");

  const header = document.getElementById("test-header");
  if (id === "screen-disc" || id === "screen-cfit") {
    header.classList.remove("hidden");
  } else {
    header.classList.add("hidden");
  }
}

function setLoading(show, text = "Mengirim jawaban Anda ke server...") {
  const el = document.getElementById("loading-overlay");
  document.getElementById("loading-text").textContent = text;
  el.classList.toggle("hidden", !show);
}

// ==================== 1. LOGIN & VALIDASI ====================
document.getElementById("login-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const loginErr = document.getElementById("login-error");
  loginErr.classList.add("hidden");

  const token = document.getElementById("token").value.trim();
  const fullName = document.getElementById("fullName").value.trim();
  const email = document.getElementById("email").value.trim();
  const phone = document.getElementById("phone").value.trim();
  const position = document.getElementById("position").value;
  const branch = document.getElementById("branch").value;

  if (!token || !fullName || !email || !phone || !position || !branch) {
    loginErr.textContent = "Mohon lengkapi seluruh kolom biodata yang bertanda bintang (*).";
    loginErr.classList.remove("hidden");
    return;
  }

  state.candidate = { token, fullName, email, phone, position, branch };
  state.testType = document.getElementById("testType").value;

  document.getElementById("active-candidate-name").textContent =
    `${state.candidate.fullName} • ${state.candidate.position}`;

  renderInstruction();
  showScreen("screen-instruction");
});

// ==================== 2. INSTRUKSI ====================
function renderInstruction() {
  const title = document.getElementById("inst-title");
  const content = document.getElementById("inst-content");
  const timerBox = document.getElementById("timer-box");

  if (state.testType === "DISC") {
    title.textContent = "Instruksi Psikotes DISC";
    timerBox.classList.add("hidden");
    content.innerHTML = `
      <p>Pada tes ini terdapat <b>${DISC_QUESTIONS.length} nomor soal</b>. Setiap nomor terdiri dari 4 pernyataan.</p>
      <ul>
        <li>Pilih satu pernyataan yang <b>PALING (P)</b> menggambarkan diri Anda.</li>
        <li>Pilih satu pernyataan yang <b>KURANG (K)</b> menggambarkan diri Anda.</li>
        <li>Anda tidak dapat memilih pernyataan yang sama untuk kolom P dan K dalam satu nomor.</li>
        <li>Kerjakan dengan jujur dan spontan sesuai kondisi diri Anda yang sebenarnya.</li>
      </ul>
    `;
  } else {
    title.textContent = "Instruksi Psikotes CFIT 3B";
    timerBox.classList.remove("hidden");
    content.innerHTML = `
      <p>Tes CFIT 3B terdiri dari <b>4 subtes</b> dengan batas waktu otomatis di setiap subtes:</p>
      <ul>
        <li><b>Subtes 1:</b> Series (Melengkapi Deret) — 3 menit</li>
        <li><b>Subtes 2:</b> Classification (Pilih 2 gambar berbeda) — 4 menit</li>
        <li><b>Subtes 3:</b> Matrices (Melengkapi Matriks) — 3 menit</li>
        <li><b>Subtes 4:</b> Conditions (Hubungan Titik) — 2,5 menit</li>
        <li>Saat waktu subtes habis, sistem akan <b>otomatis berpindah</b> ke subtes berikutnya atau mengirimkan jawaban pada subtes terakhir.</li>
      </ul>
    `;
  }
}

document.getElementById("btn-start-test").addEventListener("click", () => {
  if (state.testType === "DISC") {
    document.getElementById("active-test-title").textContent = "Psikotes DISC — Rusuhat";
    state.discIndex = 0;
    renderDiscQuestion();
    showScreen("screen-disc");
  } else {
    document.getElementById("active-test-title").textContent = "Psikotes CFIT 3B — Rusuhat";
    state.cfitSubtestIdx = 0;
    state.cfitQIdx = 0;
    startCfitSubtest();
    showScreen("screen-cfit");
  }
});

// ==================== 3. MODUL DISC ====================
function renderDiscQuestion() {
  const q = DISC_QUESTIONS[state.discIndex];
  const ans = state.discAnswers[q.id] || { most: "", least: "" };

  document.getElementById("disc-number-badge").textContent =
    `Soal ${state.discIndex + 1} dari ${DISC_QUESTIONS.length}`;
  document.getElementById("disc-error").classList.add("hidden");

  const tbody = document.getElementById("disc-options-body");
  tbody.innerHTML = q.options
    .map(
      (opt) => `
      <tr>
        <td class="col-choice">
          <input type="radio" class="disc-radio" name="disc-most" value="${opt.key}"
            ${ans.most === opt.key ? "checked" : ""}
            onchange="selectDisc('most', '${opt.key}')" />
        </td>
        <td class="col-choice">
          <input type="radio" class="disc-radio" name="disc-least" value="${opt.key}"
            ${ans.least === opt.key ? "checked" : ""}
            onchange="selectDisc('least', '${opt.key}')" />
        </td>
        <td>${opt.text}</td>
      </tr>
    `
    )
    .join("");

  document.getElementById("disc-prev").disabled = state.discIndex === 0;
  const isLast = state.discIndex === DISC_QUESTIONS.length - 1;
  document.getElementById("disc-next").classList.toggle("hidden", isLast);
  document.getElementById("disc-submit").classList.toggle("hidden", !isLast);

  const answeredCount = DISC_QUESTIONS.filter(
    (item) => state.discAnswers[item.id]?.most && state.discAnswers[item.id]?.least
  ).length;
  document.getElementById("progress-text").textContent = `${answeredCount} / ${DISC_QUESTIONS.length}`;

  const dots = document.getElementById("disc-dots");
  dots.innerHTML = DISC_QUESTIONS.map((item, idx) => {
    const done = state.discAnswers[item.id]?.most && state.discAnswers[item.id]?.least;
    return `<button type="button" class="dot ${idx === state.discIndex ? "active" : ""} ${done ? "answered" : ""}"
      onclick="state.discIndex=${idx};renderDiscQuestion();">${idx + 1}</button>`;
  }).join("");
}

window.selectDisc = function (type, key) {
  const q = DISC_QUESTIONS[state.discIndex];
  if (!state.discAnswers[q.id]) state.discAnswers[q.id] = { most: "", least: "" };
  const errEl = document.getElementById("disc-error");

  const otherType = type === "most" ? "least" : "most";
  if (state.discAnswers[q.id][otherType] === key) {
    errEl.textContent = "Pernyataan Paling (P) dan Kurang (K) tidak boleh sama!";
    errEl.classList.remove("hidden");
    renderDiscQuestion();
    return;
  }

  errEl.classList.add("hidden");
  state.discAnswers[q.id][type] = key;
  renderDiscQuestion();
};

document.getElementById("disc-prev").addEventListener("click", () => {
  if (state.discIndex > 0) {
    state.discIndex--;
    renderDiscQuestion();
  }
});

document.getElementById("disc-next").addEventListener("click", () => {
  const q = DISC_QUESTIONS[state.discIndex];
  const ans = state.discAnswers[q.id];
  if (!ans || !ans.most || !ans.least) {
    const errEl = document.getElementById("disc-error");
    errEl.textContent = "Mohon lengkapi pilihan Paling (P) dan Kurang (K) terlebih dahulu.";
    errEl.classList.remove("hidden");
    return;
  }
  state.discIndex++;
  renderDiscQuestion();
});

document.getElementById("disc-submit").addEventListener("click", async () => {
  const incomplete = DISC_QUESTIONS.findIndex(
    (item) => !state.discAnswers[item.id]?.most || !state.discAnswers[item.id]?.least
  );
  if (incomplete !== -1) {
    state.discIndex = incomplete;
    renderDiscQuestion();
    const errEl = document.getElementById("disc-error");
    errEl.textContent = `Nomor ${incomplete + 1} belum lengkap. Mohon dilengkapi sebelum mengirim.`;
    errEl.classList.remove("hidden");
    return;
  }
  await submitResults("DISC", state.discAnswers, CONFIG.DISC_GAS_URL);
});

// ==================== 4. MODUL CFIT 3B ====================
function startCfitSubtest() {
  clearInterval(state.timerInterval);
  const sub = CFIT_SUBTESTS[state.cfitSubtestIdx];
  state.timeRemaining = sub.durationSec;
  state.cfitQIdx = 0;

  updateTimerDisplay();
  state.timerInterval = setInterval(() => {
    state.timeRemaining--;
    updateTimerDisplay();
    if (state.timeRemaining <= 0) {
      clearInterval(state.timerInterval);
      nextCfitSubtest();
    }
  }, 1000);

  renderCfitQuestion();
}

function updateTimerDisplay() {
  const m = String(Math.floor(state.timeRemaining / 60)).padStart(2, "0");
  const s = String(state.timeRemaining % 60).padStart(2, "0");
  document.getElementById("timer-display").textContent = `${m}:${s}`;
}

function renderCfitQuestion() {
  const sub = CFIT_SUBTESTS[state.cfitSubtestIdx];
  const q = sub.questions[state.cfitQIdx];
  const ansKey = `${sub.id}-${q.id}`;
  const selected = state.cfitAnswers[ansKey] || [];

  document.getElementById("cfit-subtest-badge").textContent = sub.title;
  document.getElementById("cfit-number-badge").textContent =
    `Soal ${state.cfitQIdx + 1} dari ${sub.questions.length}`;
  document.getElementById("cfit-prompt").textContent = q.prompt;
  document.getElementById("cfit-image").src = q.image;
  document.getElementById("cfit-multi-note").classList.toggle("hidden", !sub.multiSelect);

  const optsWrap = document.getElementById("cfit-options");
  optsWrap.innerHTML = sub.options
    .map(
      (opt) => `
      <button type="button"
        class="cfit-opt-btn ${selected.includes(opt) ? "selected" : ""}"
        onclick="selectCfitOption('${opt}')">${opt}</button>
    `
    )
    .join("");

  document.getElementById("cfit-prev").disabled = state.cfitQIdx === 0;
  const isLastQ = state.cfitQIdx === sub.questions.length - 1;
  document.getElementById("cfit-next").classList.toggle("hidden", isLastQ);
  const finishBtn = document.getElementById("cfit-finish-subtest");
  finishBtn.classList.toggle("hidden", !isLastQ);
  finishBtn.textContent =
    state.cfitSubtestIdx === CFIT_SUBTESTS.length - 1
      ? "Selesai & Kirim Jawaban"
      : "Lanjut Subtes Berikutnya →";

  document.getElementById("progress-text").textContent =
    `Subtes ${state.cfitSubtestIdx + 1}/${CFIT_SUBTESTS.length}`;

  const dots = document.getElementById("cfit-dots");
  dots.innerHTML = sub.questions.map((item, idx) => {
    const key = `${sub.id}-${item.id}`;
    const done = state.cfitAnswers[key] && state.cfitAnswers[key].length > 0;
    return `<button type="button" class="dot ${idx === state.cfitQIdx ? "active" : ""} ${done ? "answered" : ""}"
      onclick="state.cfitQIdx=${idx};renderCfitQuestion();">${idx + 1}</button>`;
  }).join("");
}

window.selectCfitOption = function (opt) {
  const sub = CFIT_SUBTESTS[state.cfitSubtestIdx];
  const q = sub.questions[state.cfitQIdx];
  const ansKey = `${sub.id}-${q.id}`;
  let current = state.cfitAnswers[ansKey] ? [...state.cfitAnswers[ansKey]] : [];

  if (sub.multiSelect) {
    if (current.includes(opt)) {
      current = current.filter((x) => x !== opt);
    } else if (current.length < 2) {
      current.push(opt);
    }
  } else {
    current = [opt];
  }

  state.cfitAnswers[ansKey] = current;
  renderCfitQuestion();
};

document.getElementById("cfit-prev").addEventListener("click", () => {
  if (state.cfitQIdx > 0) {
    state.cfitQIdx--;
    renderCfitQuestion();
  }
});

document.getElementById("cfit-next").addEventListener("click", () => {
  const sub = CFIT_SUBTESTS[state.cfitSubtestIdx];
  if (state.cfitQIdx < sub.questions.length - 1) {
    state.cfitQIdx++;
    renderCfitQuestion();
  }
});

document.getElementById("cfit-finish-subtest").addEventListener("click", () => {
  clearInterval(state.timerInterval);
  nextCfitSubtest();
});

async function nextCfitSubtest() {
  if (state.cfitSubtestIdx < CFIT_SUBTESTS.length - 1) {
    state.cfitSubtestIdx++;
    startCfitSubtest();
  } else {
    await submitResults("CFIT3B", state.cfitAnswers, CONFIG.CFIT_GAS_URL);
  }
}

// ==================== 5. PENGIRIMAN KE GOOGLE APPS SCRIPT ====================
async function submitResults(testType, answers, endpointUrl) {
  clearInterval(state.timerInterval);
  setLoading(true);

  const payload = {
    timestamp: new Date().toISOString(),
    testType,
    candidate: state.candidate,
    answers,
  };

  try {
    if (endpointUrl) {
      await fetch(endpointUrl, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      document.getElementById("submit-status-box").textContent =
        `Status: Jawaban ${testType} atas nama ${state.candidate.fullName} berhasil dikirim ke server.`;
    } else {
      await new Promise((r) => setTimeout(r, 800));
      console.log("PAYLOAD SIAP KIRIM:", payload);
      document.getElementById("submit-status-box").textContent =
        `Mode Uji Coba Lokal: Jawaban ${testType} berhasil direkam (URL Google Apps Script belum dipasang).`;
    }
    showScreen("screen-done");
  } catch (err) {
    alert("Terjadi kendala saat mengirim jawaban. Pastikan koneksi internet stabil dan coba lagi.");
    console.error(err);
  } finally {
    setLoading(false);
  }
}
