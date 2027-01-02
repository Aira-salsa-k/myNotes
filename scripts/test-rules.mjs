// Menguji firestore.rules di emulator sendiri (port 8190). Jalankan: npm run test:rules
import { deleteApp, initializeApp } from "firebase/app";
import {
  collection, connectFirestoreEmulator, deleteDoc, doc, getDoc, getDocs, getFirestore,
  query, serverTimestamp, setDoc, setLogLevel, updateDoc, where, writeBatch,
} from "firebase/firestore";
import { buildDemoData } from "./demo-data.mjs";

setLogLevel("silent");
const apps = [];
const connect = (name, mockUserToken) => {
  const app = initializeApp({ projectId: "demo-rules", apiKey: "demo" }, name);
  apps.push(app);
  const db = getFirestore(app);
  connectFirestoreEmulator(db, "127.0.0.1", 8190, mockUserToken ? { mockUserToken } : {});
  return db;
};
const person = (uid, email_verified = true) =>
  connect(uid, { sub: uid, email: `${uid}@contoh.test`, email_verified });

const owner = connect("owner", "owner");
const ana = person("ana");
const budi = person("budi");
const admin = person("admin");
const baru = person("baru", false);
const tamu = connect("tamu");

let failed = 0;
const check = async (name, promise, isAllowed) => {
  const result = await promise.then(() => "boleh", (e) => e.code || e.message);
  const ok = isAllowed ? result === "boleh" : result === "permission-denied";
  if (!ok) failed += 1;
  console.log(`${ok ? "OK   " : "GAGAL"} ${name}${ok ? "" : ` -> ${result}`}`);
};
const allow = (name, promise) => check(name, promise, true);
const deny = (name, promise) => check(name, promise, false);

const goal = (uid, extra) => ({ userId: uid, title: "Baca buku", isComplete: false, ...extra });
const BIG = "x".repeat(900_000);

// Semua bentuk dokumen yang dipakai app diterima untuk pemiliknya
const writes = buildDemoData(new Date(), "ana");
const perKind = new Map();
writes.forEach(([col, id, data]) => {
  const kind = `${col}:${Object.keys(data).sort().join()}`;
  if (!perKind.has(kind)) perKind.set(kind, [col, id, data]);
});
for (const [kind, [col, id, data]] of perKind) await allow(`contoh ${kind.slice(0, 60)}`, setDoc(doc(ana, col, id), data));

await setDoc(doc(owner, "goals/g-ana"), goal("ana"));
await setDoc(doc(owner, "goals/g-lama"), goal("ana", { fieldLama: "abc" }));
await setDoc(doc(owner, "admins/admin"), { dibuat: true });

for (const col of ["goals", "goalCategories", "routines", "routineLogs", "pomodoroSessions"]) {
  const mine = (db, uid) => getDocs(query(collection(db, col), where("userId", "==", uid)));
  await allow(`${col}: daftar milik sendiri`, mine(ana, "ana"));
  await deny(`${col}: daftar milik orang lain`, mine(budi, "ana"));
  await deny(`${col}: daftar semua`, getDocs(collection(budi, col)));
  await deny(`${col}: tamu`, mine(tamu, "ana"));
  await deny(`${col}: email belum terverifikasi`, mine(baru, "baru"));
}
await deny("buka goal orang lain", getDoc(doc(budi, "goals/g-ana")));
await allow("buka goal yang sudah tidak ada", getDoc(doc(ana, "goals/hilang")));
await allow("hapus goal yang sudah tidak ada", deleteDoc(doc(ana, "goals/hilang")));
await deny("ubah goal orang lain", updateDoc(doc(budi, "goals/g-ana"), { title: "diubah" }));
await deny("hapus goal orang lain", deleteDoc(doc(budi, "goals/g-ana")));
await deny("buat goal atas nama orang lain", setDoc(doc(budi, "goals/x1"), goal("ana")));
await deny("serahkan goal ke orang lain", updateDoc(doc(ana, "goals/g-ana"), { userId: "budi" }));
await deny("email belum terverifikasi menyimpan", setDoc(doc(baru, "goals/x2"), goal("baru")));
await deny("tamu menyimpan", setDoc(doc(tamu, "goals/x3"), goal("tamu")));
await allow("goal lama dengan field asing tetap bisa dicentang", updateDoc(doc(ana, "goals/g-lama"), { isComplete: true }));

await deny("judul 900 KB", setDoc(doc(ana, "goals/b1"), goal("ana", { title: BIG })));
await deny("deskripsi 900 KB", updateDoc(doc(ana, "goals/g-ana"), { description: BIG }));
await deny("field asing 900 KB", setDoc(doc(ana, "goals/b2"), goal("ana", { sampah: BIG })));
await deny("riwayat centang 900 KB", updateDoc(doc(ana, "goals/g-ana"), { completedPeriods: [BIG] }));
await deny("pengingat 900 KB", updateDoc(doc(ana, "goals/g-ana"), { reminder: { enabled: true, days: [BIG] } }));
await deny("kategori 900 KB", setDoc(doc(ana, "goalCategories/b"), { userId: "ana", name: BIG }));
await deny("rutinitas 900 KB", setDoc(doc(ana, "routines/b"), { userId: "ana", title: BIG }));
await deny("catatan rutinitas 900 KB", setDoc(doc(ana, "routineLogs/b"), { userId: "ana", routineId: BIG, date: "2027-01-01" }));
await deny("pomodoro 900 KB", setDoc(doc(ana, "pomodoroSessions/b"), { userId: "ana", goalTitle: BIG, duration: 1, date: "2027-01-01" }));

const send = (db, uid, id, { content = "halo", limitId = id, extra } = {}) => {
  const batch = writeBatch(db);
  batch.set(doc(db, "feedback", id), { content, timestamp: serverTimestamp(), deviceInfo: "uji" });
  if (extra) batch.set(doc(db, "feedback", extra), { content, timestamp: serverTimestamp() });
  batch.set(doc(db, "feedbackLimits", uid), { lastId: limitId, lastAt: serverTimestamp() });
  return batch.commit();
};
await deny("masukan tanpa pembatas", setDoc(doc(ana, "feedback/f0"), { content: "a", timestamp: serverTimestamp() }));
await deny("dua masukan dalam satu kiriman", send(ana, "ana", "f1", { extra: "f1b" }));
await deny("masukan memakai pembatas orang lain", send(ana, "budi", "f1"));
await deny("masukan 900 KB", send(ana, "ana", "f1", { content: BIG }));
await allow("masukan pertama", send(ana, "ana", "f1"));
await deny("masukan kedua langsung sesudahnya", send(ana, "ana", "f2"));
await deny("hapus pembatas untuk mengakali jeda", deleteDoc(doc(ana, "feedbackLimits/ana")));
await allow("akun lain tidak ikut dibatasi", send(budi, "budi", "f3"));
await deny("masukan dari tamu", send(tamu, "tamu", "f4"));
await setDoc(doc(owner, "feedbackLimits/ana"), { lastId: "f1", lastAt: new Date(Date.now() - 26_000) });
await allow("masukan setelah 26 detik", send(ana, "ana", "f5"));
await setDoc(doc(owner, "feedbackLimits/ana"), { lastId: "f5", lastAt: new Date(Date.now() - 20_000) });
await deny("masukan setelah 20 detik", send(ana, "ana", "f6"));
await deny("pengguna biasa membaca masukan", getDocs(collection(ana, "feedback")));
await allow("admin membaca masukan", getDocs(collection(admin, "feedback")));
await allow("admin menghapus masukan", deleteDoc(doc(admin, "feedback/f1")));
await allow("cek status admin sendiri", getDoc(doc(ana, "admins/ana")));
await deny("mengangkat diri jadi admin", setDoc(doc(ana, "admins/ana"), { a: 1 }));
await deny("koleksi lain", setDoc(doc(ana, "lainnya/a"), { userId: "ana" }));

await Promise.all(apps.map(deleteApp));
console.log(failed ? `\n${failed} GAGAL` : "\nSEMUA LOLOS");
process.exit(failed ? 1 : 0);
