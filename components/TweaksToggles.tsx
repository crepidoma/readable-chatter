type TweaksTogglesProps = {
  tweaks: ChatterTweaks;
};

/** 自動展開と右側の列の非表示のオン、オフ。ポップアップと設定ページの両方に置く。 */
export function TweaksToggles({ tweaks }: TweaksTogglesProps) {
  const update = (patch: Partial<ChatterTweaks>) => void vault.chatterTweaks.setValue({ ...tweaks, ...patch });

  return (
    <div className="stack">
      <label className="check">
        <input type="checkbox" checked={tweaks.autoExpand} onChange={(event) => update({ autoExpand: event.target.checked })} />
        {i18n.t('common.autoExpand')}
      </label>
      <label className="check">
        <input type="checkbox" checked={tweaks.hideSidebar} onChange={(event) => update({ hideSidebar: event.target.checked })} />
        {i18n.t('common.hideSidebar')}
      </label>
    </div>
  );
}
