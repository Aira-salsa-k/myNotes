/** Kepekatan warna bar progres: transparan saat persennya rendah, terang penuh mulai 90%. */
export const getProgressOpacity = (percent) => Math.min(1, 0.3 + (percent / 90) * 0.7);
