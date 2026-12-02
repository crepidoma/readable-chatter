import { createPageTweaker } from './page-tweaker.ts';
import styleText from './style.css?inline';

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
    // このイベントは Navigation API の navigate イベントから、URL が切り替わる前に発火する。
    // その時点の location.href は遷移前の URL なので、イベントが持つ遷移後の URL を使う。
    ctx.addEventListener(window, 'wxt:locationchange', (event) => {
      tweaker.beforeNavigate(!isPageInScope(currentUrl, scope));
      currentUrl = event.newUrl.href;
      apply();
    });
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
