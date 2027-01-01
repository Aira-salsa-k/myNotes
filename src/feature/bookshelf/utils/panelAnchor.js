/**
 * Posisi panel `fixed` di bawah tombol navbar. Navbar memotong isinya, jadi
 * panel dirender lewat portal dan tepi kirinya dijaga tetap di layar.
 */
export const getPanelAnchor = (button, width = 380) => {
  const rect = button.getBoundingClientRect();
  const margin = 16;
  const panelWidth = Math.min(window.innerWidth - margin * 2, width);
  const maxRight = Math.max(margin, window.innerWidth - margin - panelWidth);
  const top = rect.bottom + 8;
  // visualViewport excludes the mobile browser's toolbars
  const viewportHeight = window.visualViewport?.height || window.innerHeight;
  return {
    top,
    right: Math.min(Math.max(margin, window.innerWidth - rect.right), maxRight),
    maxHeight: Math.max(240, viewportHeight - top - margin),
  };
};
