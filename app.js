const keyInput = document.querySelector("#keyInput");
const clueInput = document.querySelector("#clueInput");
const contentInput = document.querySelector("#contentInput");
const runBtn = document.querySelector("#runBtn");
const runBtnText = document.querySelector("#runBtnText");
const clearBtn = document.querySelector("#clearBtn");
const exampleBtn = document.querySelector("#exampleBtn");
const copyBtn = document.querySelector("#copyBtn");
const downloadBtn = document.querySelector("#downloadBtn");
const docBtn = document.querySelector("#docBtn");
const printBtn = document.querySelector("#printBtn");
const includeAnswer = document.querySelector("#includeAnswer");
const previewClue = document.querySelector("#previewClue");
const previewCipher = document.querySelector("#previewCipher");
const previewAnswer = document.querySelector("#previewAnswer");
const decodeModeBtn = document.querySelector("#decodeModeBtn");
const encodeModeBtn = document.querySelector("#encodeModeBtn");

const contentLabel = document.querySelector("#contentLabel");
const cipherKeyLabel = document.querySelector("#cipherKeyLabel");
const cipherKeyHint = document.querySelector("#cipherKeyHint");
const contentHint = document.querySelector("#contentHint");
const outputLabel = document.querySelector("#outputLabel");
const emptyText = document.querySelector("#emptyText");
const explainTitle = document.querySelector("#explainTitle");
const explainList = document.querySelector("#explainList");
const formatText = document.querySelector("#formatText");
const formatExample = document.querySelector("#formatExample");

const errorBox = document.querySelector("#errorBox");
const emptyState = document.querySelector("#emptyState");
const resultState = document.querySelector("#resultState");
const mainOutput = document.querySelector("#mainOutput");

const groupsSection = document.querySelector("#groupsSection");
const exportSection = document.querySelector("#exportSection");
const groupsOutput = document.querySelector("#groupsOutput");
const matrixTable = document.querySelector("#matrixTable");

let mode = "decode";
let copyValue = "";
let exportData = null;

function normalizeVietnamese(value) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/gi, "d")
    .toUpperCase();
}

function normalizeKey(value) {
  return normalizeVietnamese(value).replace(/[^A-Z0-9]/g, "");
}

function normalizePlaintext(value) {
  return (value
    .normalize("NFC")
    .toLocaleUpperCase("vi-VN")
    .match(/[\p{L}\p{N}]+/gu) || [])
    .map(toConventionWord)
    .join("");
}

function toConventionWord(word) {
  const toneMarks = { "\u0301": "S", "\u0300": "F", "\u0309": "R", "\u0303": "X", "\u0323": "J" };
  const decomposed = word.normalize("NFD");
  const tone = [...decomposed].find((character) => toneMarks[character]);
  const shape = new Set();

  if (/\u031b/u.test(decomposed) || /Ă/u.test(word)) shape.add("W");
  if (/Â/u.test(word)) shape.add("A");
  if (/Ê/u.test(word)) shape.add("E");
  if (/Ô/u.test(word)) shape.add("O");
  if (/Đ/u.test(word)) shape.add("D");

  const base = decomposed
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/Đ/g, "D")
    .replace(/[^A-Z0-9]/g, "");

  return base + [...shape].join("") + (tone ? toneMarks[tone] : "");
}

function parseGroups(value) {
  const normalized = value.toUpperCase().trim();

  if (!normalized) {
    return [];
  }

  return normalized
    .split(/\s*[-–—|,;\/\n]+\s*|\s+/)
    .map((group) => group.replace(/[^A-Z0-9]/g, ""))
    .filter(Boolean);
}

/*
  Ví dụ khóa CAMRANH:

  C A M R A N H
  3 1 5 7 2 6 4

  Chữ trùng nhau được đánh số từ trái sang phải.
*/
function getStableRanks(key) {
  const sortedCharacters = [...key]
    .map((character, index) => ({
      character,
      index
    }))
    .sort((a, b) => {
      return (
        a.character.localeCompare(b.character, "en") ||
        a.index - b.index
      );
    });

  const ranks = Array(key.length);

  sortedCharacters.forEach((item, index) => {
    ranks[item.index] = index + 1;
  });

  return ranks;
}

function decodeCamRanh(key, groups) {
  const ranks = getStableRanks(key);
  const columns = Array(key.length).fill("");

  /*
    Cụm thứ 1 được đưa vào cột có số 1,
    cụm thứ 2 vào cột có số 2...
  */
  groups.forEach((group, groupIndex) => {
    const columnIndex = ranks.indexOf(groupIndex + 1);
    columns[columnIndex] = group;
  });

  const rowCount = Math.max(...columns.map((column) => column.length));
  const rows = [];
  let plaintext = "";

  for (let rowIndex = 0; rowIndex < rowCount; rowIndex += 1) {
    const row = columns.map((column) => column[rowIndex] || "");

    rows.push(row);
    plaintext += row.join("");
  }

  return {
    ranks,
    columns,
    rows,
    plaintext
  };
}

function encodeCamRanh(key, plaintext) {
  const ranks = getStableRanks(key);
  const columns = Array.from(
    { length: key.length },
    () => ""
  );

  const rows = [];

  /*
    Ghi bạch văn theo từng hàng từ trái sang phải.
  */
  for (
    let plaintextIndex = 0;
    plaintextIndex < plaintext.length;
    plaintextIndex += key.length
  ) {
    const row = [];

    for (
      let columnIndex = 0;
      columnIndex < key.length;
      columnIndex += 1
    ) {
      const character =
        plaintext[plaintextIndex + columnIndex] || "";

      row.push(character);
      columns[columnIndex] += character;
    }

    rows.push(row);
  }

  /*
    Đọc các cột theo thứ tự số 1, 2, 3...
  */
  const groups = Array(key.length).fill("");

  columns.forEach((column, columnIndex) => {
    const groupIndex = ranks[columnIndex] - 1;
    groups[groupIndex] = column;
  });

  return {
    ranks,
    columns,
    rows,
    groups,
    ciphertext: groups.join(" - ")
  };
}

function validateKey(key) {
  if (!key) {
    return "Bạn chưa nhập khóa.";
  }

  if (key.length < 2) {
    return "Khóa phải có ít nhất 2 ký tự.";
  }

  return "";
}

function validateDecode(key, groups) {
  const keyError = validateKey(key);

  if (keyError) {
    return keyError;
  }

  if (!groups.length) {
    return "Bạn chưa nhập bản mã.";
  }

  if (groups.length !== key.length) {
    return `Khóa có ${key.length} ký tự nhưng bản mã có ${groups.length} cụm.`;
  }

  const lengths = groups.map((group) => group.length);
  const difference =
    Math.max(...lengths) - Math.min(...lengths);

  if (difference > 1) {
    return "Độ dài các cụm không hợp lệ. Các cụm chỉ nên chênh nhau tối đa 1 ký tự.";
  }

  return "";
}

function validateEncode(key, plaintext) {
  const keyError = validateKey(key);

  if (keyError) {
    return keyError;
  }

  if (!plaintext) {
    return "Bạn chưa nhập bạch văn.";
  }

  return "";
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function renderTable(key, result) {
  const keyRow = [...key]
    .map((character) => `<th>${escapeHtml(character)}</th>`)
    .join("");

  const rankRow = result.ranks
    .map((rank) => `<th>${rank}</th>`)
    .join("");

  const bodyRows = result.rows
    .map((row) => {
      const cells = row
        .map((cell) => `<td>${cell ? escapeHtml(cell) : "·"}</td>`)
        .join("");

      return `<tr>${cells}</tr>`;
    })
    .join("");

  matrixTable.innerHTML = `
    <thead>
      <tr>${keyRow}</tr>
      <tr>${rankRow}</tr>
    </thead>

    <tbody>
      ${bodyRows}
    </tbody>
  `;
}

function showError(message = "") {
  errorBox.textContent = message;
  errorBox.hidden = !message;
}

function showResult() {
  emptyState.hidden = true;
  resultState.hidden = false;
  copyBtn.disabled = false;

  resultState.classList.remove("is-visible");
  void resultState.offsetWidth;
  resultState.classList.add("is-visible");
}

function resetResult() {
  emptyState.hidden = false;
  resultState.hidden = true;
  resultState.classList.remove("is-visible");

  mainOutput.textContent = "";
  groupsOutput.textContent = "";
  groupsSection.hidden = true;
  exportSection.hidden = true;
  matrixTable.innerHTML = "";

  copyBtn.disabled = true;
  copyValue = "";
  exportData = null;
  previewClue.textContent = "";
  previewCipher.textContent = "";
  previewAnswer.hidden = true;

  showError();
}

function decode() {
  const key = normalizeKey(keyInput.value);
  const groups = parseGroups(contentInput.value);
  const error = validateDecode(key, groups);

  showError(error);

  if (error) {
    return;
  }

  const result = decodeCamRanh(key, groups);

  mainOutput.textContent = result.plaintext;
  copyValue = result.plaintext;

  groupsSection.hidden = true;
  exportSection.hidden = true;

  renderTable(key, result);
  showResult();
}

function encode() {
  const key = normalizeKey(keyInput.value);
  const plaintext = normalizePlaintext(contentInput.value);
  const clue = clueInput.value.trim();
  const error = validateEncode(key, plaintext);

  showError(error);

  if (error) {
    return;
  }

  const result = encodeCamRanh(key, plaintext);

  mainOutput.textContent = result.ciphertext;
  groupsOutput.textContent = result.groups.join(" - ");

  copyValue = result.ciphertext;
  groupsSection.hidden = false;
  exportSection.hidden = false;
  exportData = {
    clue,
    plaintext,
    ciphertext: result.ciphertext
  };
  renderExportPreview();

  renderTable(key, result);
  showResult();
}

function run() {
  if (mode === "decode") {
    decode();
  } else {
    encode();
  }
}

function setMode(newMode) {
  mode = newMode;

  const isDecode = mode === "decode";

  decodeModeBtn.classList.toggle("active", isDecode);
  encodeModeBtn.classList.toggle("active", !isDecode);

  decodeModeBtn.setAttribute(
    "aria-selected",
    String(isDecode)
  );

  encodeModeBtn.setAttribute(
    "aria-selected",
    String(!isDecode)
  );

  contentLabel.textContent = isDecode
    ? "Bản mã"
    : "Bạch văn";

  contentInput.placeholder = isDecode
    ? "Ví dụ: KI - LH - DX - BO - SN - UA - CC"
    : "Ví dụ: DKS CLUB XIN CHAO";

  contentHint.textContent = isDecode
    ? "Ngăn cách các cụm bằng dấu gạch ngang, khoảng trắng hoặc xuống dòng."
    : "Bạch văn sẽ được chuyển sang bảng quy ước Latin, ví dụ CHÀO → CHAOF và NGƯỜI → NGUOIWF.";

  runBtnText.textContent = isDecode
    ? "Giải mã"
    : "Tạo mật thư";

  outputLabel.textContent = isDecode
    ? "Bạch văn"
    : "Mật thư";

  emptyText.textContent = isDecode
    ? "Điền khóa, bản mã rồi nhấn “Giải mã”."
    : "Điền khóa, bạch văn rồi nhấn “Tạo mật thư”.";

  explainTitle.textContent = isDecode
    ? "Xem cách giải"
    : "Xem cách tạo";

  explainList.innerHTML = isDecode
    ? `
      <li>Đánh số các ký tự trong khóa theo thứ tự alphabet.</li>
      <li>Đưa từng cụm vào cột có số tương ứng.</li>
      <li>Đọc bảng theo từng hàng từ trái sang phải.</li>
    `
    : `
      <li>Đánh số các ký tự trong khóa theo thứ tự alphabet.</li>
      <li>Ghi bạch văn vào bảng theo từng hàng.</li>
      <li>Đọc các cột theo thứ tự số 1, 2, 3...</li>
    `;

  cipherKeyLabel.textContent = isDecode
    ? "Khóa giải mã"
    : "Khóa quy ước";

  cipherKeyHint.textContent = isDecode
    ? "Khóa kỹ thuật dùng để giải các cụm bản mã. Khoảng trắng và dấu tiếng Việt sẽ được tự động chuẩn hóa."
    : "Khóa kỹ thuật dùng để tạo mật thư. Không được hiển thị trong tệp xuất.";

  formatText.textContent =
    "Số cụm trong bản mã phải bằng số ký tự của khóa. Độ dài các cụm thường bằng nhau hoặc chỉ chênh nhau một ký tự.";
  formatExample.textContent =
    "Khóa: CAM RANH · Bản mã: KI - LH - DX - BO - SN - UA - CC";

  contentInput.value = "";
  resetResult();
}

runBtn.addEventListener("click", run);

decodeModeBtn.addEventListener("click", () => {
  setMode("decode");
});

encodeModeBtn.addEventListener("click", () => {
  setMode("encode");
});

clearBtn.addEventListener("click", () => {
  keyInput.value = "";
  clueInput.value = "";
  contentInput.value = "";

  resetResult();
  keyInput.focus();
});

exampleBtn.addEventListener("click", () => {
  keyInput.value = "CAM RANH";
  clueInput.value = "OTT: Cam Ranh quê tôi ơi!";

  contentInput.value = mode === "decode"
    ? "KI - LH - DX - BO - SN - UA - CC"
    : "DKS CLUB XIN CHAO";

  run();
});

function renderExportPreview() {
  if (!exportData) {
    return;
  }

  previewClue.textContent = exportData.clue || "Chưa nhập gợi ý khóa";
  previewCipher.textContent = exportData.ciphertext;
  previewAnswer.querySelector("span").textContent = exportData.plaintext;
  previewAnswer.hidden = !includeAnswer.checked;
}

clueInput.addEventListener("input", () => {
  if (!exportData) {
    return;
  }

  exportData.clue = clueInput.value.trim();
  renderExportPreview();
});

includeAnswer.addEventListener("change", renderExportPreview);

function hasExportClue() {
  if (exportData?.clue) {
    return true;
  }

  showError("Bạn chưa nhập gợi ý khóa trên mật thư.");
  clueInput.focus();
  return false;
}

function buildExportText() {
  if (!exportData) {
    return "";
  }

  const lines = [
    `Khóa: ${exportData.clue}`,
    "Bản tin:",
    exportData.ciphertext
  ];

  if (includeAnswer.checked) {
    lines.push("", "", "", `Bạch văn: ${exportData.plaintext}`);
  }

  return lines.join("\n");
}

function downloadFile(content, filename, type) {
  const blob = new Blob(["\uFEFF", content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function exportFilename(extension) {
  return includeAnswer.checked
    ? `mat-thu-kem-dap-an.${extension}`
    : `mat-thu.${extension}`;
}

downloadBtn.addEventListener("click", () => {
  if (!hasExportClue()) {
    return;
  }
  const text = buildExportText();

  if (text) {
    downloadFile(text, exportFilename("txt"), "text/plain;charset=utf-8");
  }
});

docBtn.addEventListener("click", () => {
  if (!hasExportClue()) {
    return;
  }

  const answer = includeAnswer.checked
    ? `<p class="answer"><strong>Bạch văn:</strong> ${escapeHtml(exportData.plaintext)}</p>`
    : "";

  const documentHtml = `<!doctype html>
  <html lang="vi">
    <head>
      <meta charset="utf-8">
      <style>
        body { font-family: Arial, sans-serif; font-size: 12pt; line-height: 1.55; }
        p { margin: 0 0 12pt; }
        .message { white-space: pre-wrap; }
        .answer { margin-top: 42pt; }
      </style>
    </head>
    <body>
      <p><strong>Khóa:</strong> ${escapeHtml(exportData.clue)}</p>
      <p><strong>Bản tin:</strong></p>
      <p class="message">${escapeHtml(exportData.ciphertext)}</p>
      ${answer}
    </body>
  </html>`;

  downloadFile(documentHtml, exportFilename("doc"), "application/msword;charset=utf-8");
});

printBtn.addEventListener("click", () => {
  if (!hasExportClue()) {
    return;
  }

  const printWindow = window.open("", "_blank");

  if (!printWindow) {
    showError("Trình duyệt đang chặn cửa sổ in. Hãy cho phép pop-up rồi thử lại.");
    return;
  }

  const answer = includeAnswer.checked
    ? `<p class="answer"><strong>Bạch văn:</strong> ${escapeHtml(exportData.plaintext)}</p>`
    : "";

  printWindow.document.write(`
    <!doctype html>
    <html lang="vi">
      <head>
        <meta charset="utf-8">
        <title>Mật thư Cam Ranh</title>
        <style>
          @page { size: A4; margin: 22mm; }
          body { font-family: Arial, sans-serif; color: #10203a; line-height: 1.7; }
          h1 { margin: 0 0 28px; font-size: 25px; }
          .sheet { max-width: 700px; margin: 0 auto; }
          p { margin: 0 0 14px; font-size: 15px; }
          .message { white-space: pre-wrap; letter-spacing: .05em; }
          .answer { margin-top: 54px; }
        </style>
      </head>
      <body>
        <main class="sheet">
          <p><strong>Khóa:</strong> ${escapeHtml(exportData.clue)}</p>
          <p><strong>Bản tin:</strong></p>
          <p class="message">${escapeHtml(exportData.ciphertext)}</p>
          ${answer}
        </main>
        <script>window.onload = () => window.print();<\/script>
      </body>
    </html>
  `);
  printWindow.document.close();
});

copyBtn.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(copyValue);

    const originalText = copyBtn.textContent;
    copyBtn.textContent = "Đã sao chép";

    setTimeout(() => {
      copyBtn.textContent = originalText;
    }, 1200);
  } catch {
    showError(
      "Không thể sao chép tự động. Hãy sao chép kết quả thủ công."
    );
  }
});

[keyInput, contentInput].forEach((element) => {
  element.addEventListener("keydown", (event) => {
    if (
      (event.ctrlKey || event.metaKey) &&
      event.key === "Enter"
    ) {
      run();
    }
  });
});

setMode("decode");
