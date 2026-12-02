import { createPageTweaker } from './page-tweaker.ts';
import styleText from './style.css?inline';

// TypeScript 5.9 の DOM の型定義には Navigation API がないので、使う部分だけを宣言する。
type NavigateEvent = Event & { readonly destination: { readonly url: string; readonly sameDocument: boolean } };
declare const navigation: {
  addEventListener(type: 'navigate', listener: (event: NavigateEvent) => void, options?: AddEventListenerOptions): void;
};

export default defineContentScript({
  matches: ['https://*.lightning.force.com/*'],
  // 利用者が許可した組織にだけ登録するため、マニフェストには書かずに background で登録する。
  registration: 'runtime',
  async main(ctx) {
    const style = document.createElement('style');
    style.textContent = styleText;
    document.head.append(style);

    const tweaker = createPageTweaker();
    let tweaks = await vault.chatterTweaks.getValue();
    let scope = await vault.pageScope.getValue();
    let currentUrl = location.href;

    const apply = () => {
      const inScope = isPageInScope(currentUrl, scope);
      tweaker.update({
        recordId: extractRecordId(currentUrl),
        autoExpand: inScope && tweaks.autoExpand,
        hideSidebar: inScope && tweaks.hideSidebar,
      });
    };

    // Lightning は画面遷移でページを読み込み直さないので、URL が変わるたびに判定し直す。
    // navigate イベントは URL が切り替わる前に発火する。その時点の location.href は遷移前の URL なので、遷移後の URL を使う。
    // ページを読み込み直す移動(sameDocument が false)は追わない。移動すれば content script ごと読み込み直され、
    // ダウンロードのリンクのように画面が残る場合は URL が変わらないため。
    navigation.addEventListener(
      'navigate',
      (event) => {
        const newUrl = event.destination.url;
        if (!event.destination.sameDocument || newUrl === currentUrl) {
          return;
        }
        tweaker.beforeNavigate(!isPageInScope(currentUrl, scope));
        currentUrl = newUrl;
        apply();
      },
      { signal: ctx.signal },
    );
    const unwatchTweaks = vault.chatterTweaks.watch((value) => {
      tweaks = value;
      apply();
    });
    const unwatchScope = vault.pageScope.watch((value) => {
      scope = value;
      apply();
    });

    ctx.onInvalidated(() => {
      unwatchTweaks();
      unwatchScope();
      tweaker.dispose();
      style.remove();
    });

    apply();
  },
});
