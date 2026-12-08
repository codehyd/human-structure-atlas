/** 页面是否有打开的 `<dialog>`（署名等模态）。 */
export function isNativeDialogOpen(): boolean {
  return typeof document !== 'undefined' && document.querySelector('dialog[open]') !== null;
}