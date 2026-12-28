// Kiểm lỗi JavaScript (ESLint) – CHỈ bật luật bắt lỗi thật (biến chưa khai báo, khoá trùng, mã không bao giờ chạy...),
// KHÔNG ép kiểu viết / định dạng. Chạy trong GitHub Action "Tự động" (bước kiểm thử) – lỗi thì web không lên.
// Chạy tay: npm i --no-save eslint@9 globals@16 && npx eslint .
import globals from "globals";

export default [
  { ignores: ["**/*.min.js", "kbm/jsQR.js", "node_modules/**", "tools/**/*-src/**", ".claude/**", ".impeccable/**"] },
  {
    files: ["**/*.js"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "script",
      globals: {
        ...globals.browser,
        ...globals.serviceworker,
        // Biến dùng chung giữa các file của web (khai báo ở file khác, gắn vào window)
        MF: "readonly", mfSK: "readonly", DEM: "readonly", MF_KHUNG_SB: "writable", ChiKet: "readonly", MFIC: "readonly",
        // Thư viện ngoài tải bằng <script>
        turnstile: "readonly", qrcode: "readonly", jsQR: "readonly", define: "readonly",
      },
    },
    rules: {
      "no-undef": "error",
      "no-dupe-keys": "error",
      "no-dupe-args": "error",
      "no-dupe-else-if": "error",
      "no-duplicate-case": "error",
      "no-unreachable": "error",
      "no-redeclare": "error",
      "no-self-assign": "error",
      "no-func-assign": "error",
      "no-const-assign": "error",
      "no-import-assign": "error",
      "use-isnan": "error",
      "valid-typeof": "error",
      "no-unsafe-negation": "error",
      "no-sparse-arrays": "error",
      "no-cond-assign": ["error", "except-parens"],
      "no-compare-neg-zero": "error",
      "no-loss-of-precision": "error",
      "no-unsafe-finally": "error",
      "no-obj-calls": "error",
      "getter-return": "error",
    },
  },
];
