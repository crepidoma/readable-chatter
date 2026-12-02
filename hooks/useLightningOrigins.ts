import { useCallback, useEffect, useState } from 'react';

/** 利用者が許可した組織の Lightning のホスト権限(`https://<host>/*`)の一覧。読み込むまでは undefined。 */
export function useLightningOrigins(): string[] | undefined {
  const [origins, setOrigins] = useState<string[]>();

  const refresh = useCallback(async () => {
    const { origins: granted = [] } = await browser.permissions.getAll();
    setOrigins(granted.filter((origin) => isLightningOriginPattern(origin)));
  }, []);

  useEffect(() => {
    void refresh();
    browser.permissions.onAdded.addListener(refresh);
    browser.permissions.onRemoved.addListener(refresh);
    return () => {
      browser.permissions.onAdded.removeListener(refresh);
      browser.permissions.onRemoved.removeListener(refresh);
    };
  }, [refresh]);

  return origins;
}
