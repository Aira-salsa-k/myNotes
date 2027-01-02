// Mengisi emulator Firebase lokal dengan akun & data contoh untuk demo/rekaman.
// Dijalankan otomatis oleh `npm run demo`. Tidak pernah menyentuh project asli:
// alamatnya dikunci ke 127.0.0.1 dan project id berawalan "demo-".
import { deleteApp, initializeApp } from "firebase/app";
import {
  connectFirestoreEmulator,
  doc,
  getFirestore,
  writeBatch,
} from "firebase/firestore";
import { buildDemoData } from "./demo-data.mjs";

const PROJECT_ID = "demo-reminderkuh";
const UID = "demo-user";
const EMAIL = "demo@reminderkuh.test";
const PASSWORD = "demo1234";

const now = new Date();
if (process.env.VITE_DEMO_DATE) {
  const [y, m, d] = process.env.VITE_DEMO_DATE.split("-").map(Number);
  now.setFullYear(y, m - 1, d);
}
const writes = buildDemoData(now, UID);

// --- Kirim ke emulator ---
const res = await fetch(
  `http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/projects/${PROJECT_ID}/accounts`,
  {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer owner" },
    body: JSON.stringify({
      localId: UID, email: EMAIL, password: PASSWORD,
      displayName: "Demo", emailVerified: true,
    }),
  }
);
if (!res.ok) {
  const message = await res.text();
  // Akun sudah ada = mengisi ulang data ke demo yang sedang berjalan
  if (!/DUPLICATE_LOCAL_ID|EMAIL_EXISTS/.test(message)) {
    throw new Error(`Gagal membuat akun demo: ${message}`);
  }
}

const app = initializeApp({ projectId: PROJECT_ID, apiKey: "demo-key" });
const db = getFirestore(app);
// "owner" melewati firestore.rules, hanya dikenal oleh emulator
connectFirestoreEmulator(db, "127.0.0.1", 8080, { mockUserToken: "owner" });
const commits = [];
for (let i = 0; i < writes.length; i += 450) {
  const batch = writeBatch(db);
  writes.slice(i, i + 450).forEach(([col, id, data]) => batch.set(doc(db, col, id), data));
  commits.push(batch.commit());
}
await Promise.all(commits);
await deleteApp(app);

console.log(`
  Akun demo siap (${writes.length} dokumen contoh)
  Buka     : http://localhost:5180
  Tanggal  : ${now.toLocaleDateString("sv")} (ubah VITE_DEMO_DATE di .env.demo)
  Email    : ${EMAIL}
  Password : ${PASSWORD}
  Berhenti : Ctrl+C (data demo direset setiap dijalankan)
`);
