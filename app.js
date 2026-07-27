const keyInput = document.querySelector("#keyInput");
const contentInput = document.querySelector("#contentInput");
const runBtn = document.querySelector("#runBtn");
const runBtnText = document.querySelector("#runBtnText");
const clearBtn = document.querySelector("#clearBtn");
const exampleBtn = document.querySelector("#exampleBtn");
const copyBtn = document.querySelector("#copyBtn");

const decodeModeBtn = document.querySelector("#decodeModeBtn");
const encodeModeBtn = document.querySelector("#encodeModeBtn");

const contentLabel = document.querySelector("#contentLabel");
const contentHint = document.querySelector("#contentHint");
const outputLabel = document.querySelector("#outputLabel");
const emptyText = document.querySelector("#emptyText");
const explainTitle = document.querySelector("#explainTitle");
const explainList = document.querySelector("#explainList");

const errorBox = document.querySelector("#errorBox");
const emptyState = document.querySelector("#emptyState");
const resultState = document.querySelector("#resultState");
const mainOutput = document.querySelector("#mainOutput");

const groupsSection = document.querySelector("#groupsSection");
const groupsOutput = document.querySelector("#groupsOutput");
const matrixTable = document.querySelector("#matrixTable");

let mode = "decode";
let copyValue = "";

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
  return normalizeVietnamese(value).replace(/[^A-Z0-9]/g, "");
}

function parseGroups(value) {
  const normalized = normalizeVietnamese(value).trim();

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
}

function resetResult() {
  emptyState.hidden = false;
  resultState.hidden = true;

  mainOutput.textContent = "";
  groupsOutput.textContent = "";
  groupsSection.hidden = true;
  matrixTable.innerHTML = "";

  copyBtn.disabled = true;
  copyValue = "";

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

  renderTable(key, result);
  showResult();
}

function encode() {
  const key = normalizeKey(keyInput.value);
  const plaintext = normalizePlaintext(contentInput.value);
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
    : "Khoảng trắng, dấu câu và dấu tiếng Việt sẽ được tự động loại bỏ.";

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
  contentInput.value = "";

  resetResult();
  keyInput.focus();
});

exampleBtn.addEventListener("click", () => {
  keyInput.value = "CAM RANH";

  contentInput.value =
    mode === "decode"
      ? "KI - LH - DX - BO - SN - UA - CC"
      : "DKS CLUB XIN CHAO";

  run();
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