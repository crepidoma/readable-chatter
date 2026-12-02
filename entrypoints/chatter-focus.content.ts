// Chatter は「投稿を展開」で全文を描き直した後に、その投稿へフォーカスを移してスクロールする。
// 画面を開いた直後に自動展開すると、最後に展開した投稿の位置までスクロールしてしまう。
// スクロールした後に位置を戻す方法では、Chatter が複数のタスクに分けてフォーカスを移すため戻しきれない。
// そこで、自動展開した直後に投稿へ移るフォーカスだけ、スクロールしないようにする。
// ページのスクリプトが呼ぶ focus() を置き換えるため、main world で、ページのスクリプトより前に実行する。
export default defineContentScript({
  matches: ['https://*.lightning.force.com/*'],
  world: 'MAIN',
  runAt: 'document_start',
  // 利用者が許可した組織にだけ登録するため、マニフェストには書かずに background で登録する。
  registration: 'runtime',
  main() {
    const originalFocus = HTMLElement.prototype.focus;

    const isJustAutoExpanded = () => {
      const expandedAt = Number(document.documentElement.getAttribute(AUTO_EXPANDED_AT_ATTRIBUTE));
      return expandedAt > 0 && Date.now() - expandedAt <= FOCUS_AFTER_EXPAND_MS;
    };

    HTMLElement.prototype.focus = function focus(this: HTMLElement, options?: FocusOptions) {
      if (isJustAutoExpanded() && this.matches(EXPANDED_BODY_SELECTOR)) {
        originalFocus.call(this, { ...options, preventScroll: true });
        return;
      }
      originalFocus.call(this, options);
    };
  },
});
