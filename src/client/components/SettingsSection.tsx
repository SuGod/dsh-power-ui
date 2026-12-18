/**
 * Native DSH Settings section for `dsh-power-ui` (`settings.section`, `id: 'dsh-power-ui'`).
 */

import React, { useEffect, useState, useSyncExternalStore } from 'react';
import { getPaletteSwatch, resolveEffectiveSidebarPalette } from '../../shared/palettes.ts';
import {
  ANIMATION_FPS_OPTIONS,
  COMPOSER_BEAM_PALETTES,
  SIDEBAR_BEAM_PALETTES,
  SIDEBAR_PROJECT_LIMIT_OPTIONS,
  type ComposerBeamPalette,
  type SidebarBeamPalette,
  type SidebarBeamStyle,
} from '../../shared/settings.ts';
import { DSH_ENGINE_RANGE, sanitizeHttpsUrl } from '../../shared/version.ts';
import type { SettingsSectionOwnerProps } from '../dsh-contracts.d.ts';
import type { ClientStore } from '../store.ts';
import { EffortSliderSettings } from './EffortSliderSettings.tsx';
import {
  BeamStagePreview,
  Button,
  ComposerStagePreview,
  PalettePills,
  SectionGroup,
  Segmented,
  SelectMenu,
  SettingRow,
  SettingsPage,
  SliderRow,
  SubDrawer,
  SubToggleRow,
  Switch,
} from '../ui/Primitives.tsx';

function formatBeamSpeed(value: number): string {
  return `${(value / 100).toFixed(2).replace(/0$/, '')}x`;
}

function PlayIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
      <path d="M3 2.3L9.8 6L3 9.7V2.3Z" />
    </svg>
  );
}

function StopIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
      <rect x="2.5" y="2.5" width="7" height="7" rx="1.2" />
    </svg>
  );
}

export function SettingsSection({
  store,
}: SettingsSectionOwnerProps & { store: ClientStore }) {
  const snapshot = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
  const { settings, error, beamPreview, sidebarBeamPreview, version, schemaVersion, checkingUpdate, updateCheck } =
    snapshot;
  const [copiedUpgrade, setCopiedUpgrade] = useState(false);
  const [copiedTarball, setCopiedTarball] = useState(false);
  const t = store.t;

  // Automatically clear transient live previews whenever the Settings view closes or unmounts.
  useEffect(() => {
    return () => {
      store.clearPreviews();
    };
  }, [store]);

  useEffect(() => {
    if (!copiedUpgrade) return;
    const timer = window.setTimeout(() => setCopiedUpgrade(false), 1800);
    return () => window.clearTimeout(timer);
  }, [copiedUpgrade]);

  useEffect(() => {
    if (!copiedTarball) return;
    const timer = window.setTimeout(() => setCopiedTarball(false), 1800);
    return () => window.clearTimeout(timer);
  }, [copiedTarball]);

  const composerPaletteItems = COMPOSER_BEAM_PALETTES.map((key) => ({
    value: key,
    label: t(`palette.${key}`),
    swatch: getPaletteSwatch(key),
  }));

  const sidebarPaletteItems = SIDEBAR_BEAM_PALETTES.map((key) => ({
    value: key,
    label: t(`palette.${key}`),
    swatch: getPaletteSwatch(
      key === 'sync' ? settings.composerWorkingBeamPalette : key,
    ),
  }));

  const effectiveSidebarPalette = resolveEffectiveSidebarPalette(
    settings.sidebarRunningBeamPalette,
    settings.composerWorkingBeamPalette,
  );

  const fpsOptions = ANIMATION_FPS_OPTIONS.map((fps) => ({
    value: fps,
    label:
      fps === 0
        ? t('effects.animationFps.matchDisplay')
        : t('effects.animationFps.fps', { fps }),
  }));

  const projectLimitOptions = SIDEBAR_PROJECT_LIMIT_OPTIONS.map((limit) => ({
    value: limit,
    label:
      limit === 0
        ? t('sidebar.projectLimit.default')
        : limit === -1
          ? t('sidebar.projectLimit.all')
          : t('sidebar.projectLimit.count', { count: limit }),
  }));

  const sidebarStyleOptions: readonly { value: SidebarBeamStyle; label: string }[] = [
    { value: 'sweep', label: t('effects.sidebarStyle.sweep') },
    { value: 'pulse-inner', label: t('effects.sidebarStyle.pulseInner') },
    { value: 'pulse-outside', label: t('effects.sidebarStyle.pulseOutside') },
  ];

  return (
    <SettingsPage>
      <h2 className="dsh-pui-page-title">{t('page.title')}</h2>

      {error ? (
        <div className="dsh-pui-alert dsh-pui-alert-with-actions" role="alert">
          <span className="dsh-pui-alert-text">{error}</span>
          <span className="dsh-pui-alert-actions">
            <Button
              variant="ghost"
              size="sm"
              testId="dsh-pui-btn-retry-sync"
              onClick={() => void store.retrySync()}
            >
              {t('common.retry')}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              testId="dsh-pui-btn-dismiss-error"
              onClick={() => store.dismissError()}
            >
              {t('common.dismiss')}
            </Button>
          </span>
        </div>
      ) : null}

      <SectionGroup title={t('base.group')}>
        <SettingRow
          title={t('base.enabled.title')}
          description={t('base.enabled.desc')}
          testId="dsh-pui-row-enabled"
          control={
            <Switch
              checked={settings.enabled}
              ariaLabel={t('base.enabled.title')}
              testId="dsh-pui-switch-enabled"
              onChange={(enabled) => void store.update({ enabled })}
            />
          }
        />
      </SectionGroup>

      {settings.enabled ? (
        <>
          <SectionGroup
            title={t('effects.group')}
            action={
              <Button
                variant="ghost"
                size="sm"
                testId="dsh-pui-reset-effects"
                onClick={() => void store.resetGroup('effects')}
              >
                {t('common.resetDefaults')}
              </Button>
            }
          >
            <SettingRow
              title={t('effects.animationFps.title')}
              description={t('effects.animationFps.desc')}
              testId="dsh-pui-row-animationFps"
              control={
                <SelectMenu
                  value={settings.animationFps}
                  ariaLabel={t('effects.animationFps.title')}
                  testId="dsh-pui-select-animationFps"
                  options={fpsOptions}
                  onChange={(animationFps) => void store.update({ animationFps })}
                />
              }
            />

            <SettingRow
              title={t('effects.composerWorkingBeam.title')}
              description={t('effects.composerWorkingBeam.desc')}
              testId="dsh-pui-row-composerWorkingBeam"
              control={
                <Switch
                  checked={settings.composerWorkingBeam}
                  ariaLabel={t('effects.composerWorkingBeam.title')}
                  testId="dsh-pui-switch-composerWorkingBeam"
                  onChange={(composerWorkingBeam) => void store.update({ composerWorkingBeam })}
                />
              }
            >
              {settings.composerWorkingBeam ? (
                <SubDrawer testId="dsh-pui-drawer-composerWorkingBeam">
                  <div className="dsh-pui-subrow">
                    <div className="dsh-pui-submeta">
                      <div className="dsh-pui-subtitle">{t('effects.composerPalette.title')}</div>
                      <div className="dsh-pui-subdesc">{t('effects.composerPalette.desc')}</div>
                    </div>
                    <PalettePills<ComposerBeamPalette>
                      value={settings.composerWorkingBeamPalette}
                      items={composerPaletteItems}
                      ariaLabel={t('effects.composerPalette.title')}
                      onChange={(composerWorkingBeamPalette) =>
                        void store.update({ composerWorkingBeamPalette })
                      }
                    />
                  </div>

                  <div className="dsh-pui-subrow-divided">
                    <SliderRow
                      label={t('effects.composerSpeed.title')}
                      value={settings.composerWorkingBeamSpeed}
                      displayValue={formatBeamSpeed(settings.composerWorkingBeamSpeed)}
                      testId="dsh-pui-slider-composerWorkingBeamSpeed"
                      onChange={(composerWorkingBeamSpeed) =>
                        void store.update({ composerWorkingBeamSpeed })
                      }
                    />
                  </div>

                  <div className="dsh-pui-subrow-divided">
                    <SliderRow
                      label={t('effects.composerThickness.title')}
                      value={settings.composerWorkingBeamThickness}
                      displayValue={`${settings.composerWorkingBeamThickness}%`}
                      testId="dsh-pui-slider-composerWorkingBeamThickness"
                      onChange={(composerWorkingBeamThickness) =>
                        void store.update({ composerWorkingBeamThickness })
                      }
                    />
                  </div>

                  <div className="dsh-pui-subrow dsh-pui-subrow-divided">
                    <div className="dsh-pui-submeta">
                      <div className="dsh-pui-subtitle">{t('effects.composerStage.title')}</div>
                      <div className="dsh-pui-subdesc">{t('effects.composerStage.desc')}</div>
                    </div>
                  </div>
                  <ComposerStagePreview
                    palette={settings.composerWorkingBeamPalette}
                    speedPercent={settings.composerWorkingBeamSpeed}
                    thicknessPercent={settings.composerWorkingBeamThickness}
                  />

                  <div className="dsh-pui-subrow dsh-pui-subrow-divided">
                    <div className="dsh-pui-submeta">
                      <div className="dsh-pui-subtitle">{t('effects.preview.title')}</div>
                      <div className="dsh-pui-subdesc">
                        {beamPreview
                          ? t('effects.composerPreview.activeDesc')
                          : t('effects.composerPreview.idleDesc')}
                      </div>
                    </div>
                    <Button
                      variant={beamPreview ? 'primary' : 'outline'}
                      size="sm"
                      pressed={beamPreview}
                      testId="dsh-pui-btn-composerPreview"
                      onClick={() => store.setBeamPreview(!beamPreview)}
                    >
                      {beamPreview ? <StopIcon /> : <PlayIcon />}
                      <span>
                        {beamPreview ? t('effects.preview.stop') : t('effects.preview.start')}
                      </span>
                    </Button>
                  </div>
                </SubDrawer>
              ) : null}
            </SettingRow>

            <SettingRow
              title={t('effects.sidebarRunningBeam.title')}
              description={t('effects.sidebarRunningBeam.desc')}
              testId="dsh-pui-row-sidebarRunningBeam"
              control={
                <Switch
                  checked={settings.sidebarRunningBeam}
                  ariaLabel={t('effects.sidebarRunningBeam.title')}
                  testId="dsh-pui-switch-sidebarRunningBeam"
                  onChange={(sidebarRunningBeam) => void store.update({ sidebarRunningBeam })}
                />
              }
            >
              {settings.sidebarRunningBeam ? (
                <SubDrawer testId="dsh-pui-drawer-sidebarRunningBeam">
                  <div className="dsh-pui-subrow">
                    <div className="dsh-pui-submeta">
                      <div className="dsh-pui-subtitle">{t('effects.sidebarStyle.title')}</div>
                      <div className="dsh-pui-subdesc">{t('effects.sidebarStyle.desc')}</div>
                    </div>
                    <Segmented<SidebarBeamStyle>
                      value={settings.sidebarRunningBeamStyle}
                      options={sidebarStyleOptions}
                      ariaLabel={t('effects.sidebarStyle.title')}
                      testId="dsh-pui-segmented-sidebarRunningBeamStyle"
                      onChange={(sidebarRunningBeamStyle) =>
                        void store.update({ sidebarRunningBeamStyle })
                      }
                    />
                  </div>

                  <div className="dsh-pui-subrow dsh-pui-subrow-divided">
                    <div className="dsh-pui-submeta">
                      <div className="dsh-pui-subtitle">{t('effects.sidebarPalette.title')}</div>
                      <div className="dsh-pui-subdesc">{t('effects.sidebarPalette.desc')}</div>
                    </div>
                    <PalettePills<SidebarBeamPalette>
                      value={settings.sidebarRunningBeamPalette}
                      items={sidebarPaletteItems}
                      ariaLabel={t('effects.sidebarPalette.title')}
                      onChange={(sidebarRunningBeamPalette) =>
                        void store.update({ sidebarRunningBeamPalette })
                      }
                    />
                  </div>

                  <div className="dsh-pui-subrow-divided">
                    <SliderRow
                      label={t('effects.sidebarSpeed.title')}
                      value={settings.sidebarRunningBeamSpeed}
                      displayValue={formatBeamSpeed(settings.sidebarRunningBeamSpeed)}
                      testId="dsh-pui-slider-sidebarRunningBeamSpeed"
                      onChange={(sidebarRunningBeamSpeed) =>
                        void store.update({ sidebarRunningBeamSpeed })
                      }
                    />
                  </div>

                  <div className="dsh-pui-stage-pair">
                    <BeamStagePreview
                      palette={effectiveSidebarPalette}
                      style={settings.sidebarRunningBeamStyle}
                      speedPercent={settings.sidebarRunningBeamSpeed}
                      sampleText={t('effects.sidebarStage.sample')}
                      badgeText={t('effects.sidebarStage.badge')}
                    />
                    <BeamStagePreview
                      palette={effectiveSidebarPalette}
                      style={settings.sidebarRunningBeamStyle}
                      speedPercent={settings.sidebarRunningBeamSpeed}
                      sampleText={t('effects.sidebarStage.waitingSample')}
                      badgeText={t('effects.sidebarStage.waitingBadge')}
                      state="waiting"
                    />
                  </div>

                  <div className="dsh-pui-subrow dsh-pui-subrow-divided">
                    <div className="dsh-pui-submeta">
                      <div className="dsh-pui-subtitle">{t('effects.preview.title')}</div>
                      <div className="dsh-pui-subdesc">
                        {sidebarBeamPreview
                          ? t('effects.sidebarPreview.activeDesc')
                          : t('effects.sidebarPreview.idleDesc')}
                      </div>
                    </div>
                    <Button
                      variant={sidebarBeamPreview ? 'primary' : 'outline'}
                      size="sm"
                      pressed={sidebarBeamPreview}
                      testId="dsh-pui-btn-sidebarPreview"
                      onClick={() => store.setSidebarBeamPreview(!sidebarBeamPreview)}
                    >
                      {sidebarBeamPreview ? <StopIcon /> : <PlayIcon />}
                      <span>
                        {sidebarBeamPreview
                          ? t('effects.preview.stop')
                          : t('effects.preview.start')}
                      </span>
                    </Button>
                  </div>

                  <SubToggleRow
                    title={t('effects.sidebarHideNativeSpinner.title')}
                    description={t('effects.sidebarHideNativeSpinner.desc')}
                    checked={settings.sidebarHideNativeSpinner}
                    divided
                    testId="dsh-pui-row-sidebarHideNativeSpinner"
                    onChange={(sidebarHideNativeSpinner) =>
                      void store.update({ sidebarHideNativeSpinner })
                    }
                  />
                </SubDrawer>
              ) : null}
            </SettingRow>
          </SectionGroup>

          <SectionGroup
            title={t('sidebar.group')}
            action={
              <Button
                variant="ghost"
                size="sm"
                testId="dsh-pui-reset-sidebar"
                onClick={() => void store.resetGroup('sidebar')}
              >
                {t('common.resetDefaults')}
              </Button>
            }
          >
            <SettingRow
              title={t('sidebar.titleContext.title')}
              description={t('sidebar.titleContext.desc')}
              testId="dsh-pui-row-sidebarTitleContext"
              control={
                <Switch
                  checked={settings.sidebarTitleContext}
                  ariaLabel={t('sidebar.titleContext.title')}
                  onChange={(sidebarTitleContext) => void store.update({ sidebarTitleContext })}
                />
              }
            />

            <SettingRow
              title={t('sidebar.runningGroup.title')}
              description={t('sidebar.runningGroup.desc')}
              testId="dsh-pui-row-sidebarRunningGroup"
              control={
                <Switch
                  checked={settings.sidebarRunningGroup}
                  ariaLabel={t('sidebar.runningGroup.title')}
                  testId="dsh-pui-switch-sidebarRunningGroup"
                  onChange={(sidebarRunningGroup) => void store.update({ sidebarRunningGroup })}
                />
              }
            >
              {settings.sidebarRunningGroup ? (
                <SubDrawer testId="dsh-pui-drawer-sidebarRunningGroup">
                  <SubToggleRow
                    title={t('sidebar.runningGroupKeepUnread.title')}
                    description={t('sidebar.runningGroupKeepUnread.desc')}
                    checked={settings.sidebarRunningGroupKeepUnread}
                    onChange={(sidebarRunningGroupKeepUnread) =>
                      void store.update({ sidebarRunningGroupKeepUnread })
                    }
                  />
                  <SubToggleRow
                    title={t('sidebar.runningGroupKeepRead.title')}
                    description={t('sidebar.runningGroupKeepRead.desc')}
                    checked={settings.sidebarRunningGroupKeepRead}
                    divided
                    onChange={(sidebarRunningGroupKeepRead) =>
                      void store.update({ sidebarRunningGroupKeepRead })
                    }
                  />
                </SubDrawer>
              ) : null}
            </SettingRow>

            <SettingRow
              title={t('sidebar.projectLimit.title')}
              description={t('sidebar.projectLimit.desc')}
              testId="dsh-pui-row-sidebarProjectLimit"
              control={
                <SelectMenu
                  value={settings.sidebarProjectLimit}
                  ariaLabel={t('sidebar.projectLimit.title')}
                  testId="dsh-pui-select-sidebarProjectLimit"
                  options={projectLimitOptions}
                  onChange={(sidebarProjectLimit) => void store.update({ sidebarProjectLimit })}
                />
              }
            />

            <SettingRow
              title={t('sidebar.taskbarBadge.title')}
              description={t('sidebar.taskbarBadge.desc')}
              testId="dsh-pui-row-taskbarBadge"
              control={
                <Switch
                  checked={settings.taskbarBadge}
                  ariaLabel={t('sidebar.taskbarBadge.title')}
                  onChange={(taskbarBadge) => void store.update({ taskbarBadge })}
                />
              }
            />

            <SettingRow
              title={t('sidebar.keepTurnOutline.title')}
              description={t('sidebar.keepTurnOutline.desc')}
              testId="dsh-pui-row-keepTurnOutline"
              control={
                <Switch
                  checked={settings.keepTurnOutline}
                  ariaLabel={t('sidebar.keepTurnOutline.title')}
                  onChange={(keepTurnOutline) => void store.update({ keepTurnOutline })}
                />
              }
            />

            <SettingRow
              title={t('sidebar.keepOverviewOpen.title')}
              description={t('sidebar.keepOverviewOpen.desc')}
              testId="dsh-pui-row-keepOverviewOpen"
              control={
                <Switch
                  checked={settings.keepOverviewOpen}
                  ariaLabel={t('sidebar.keepOverviewOpen.title')}
                  onChange={(keepOverviewOpen) => void store.update({ keepOverviewOpen })}
                />
              }
            />

            <SettingRow
              title={t('sidebar.pinOverview.title')}
              description={t('sidebar.pinOverview.desc')}
              testId="dsh-pui-row-pinOverview"
              control={
                <Switch
                  checked={settings.pinOverview}
                  ariaLabel={t('sidebar.pinOverview.title')}
                  onChange={(pinOverview) => void store.update({ pinOverview })}
                />
              }
            />

            <SettingRow
              title={t('sidebar.composerGitBar.title')}
              description={t('sidebar.composerGitBar.desc')}
              testId="dsh-pui-row-composerGitBar"
              control={
                <Switch
                  checked={settings.composerGitBar}
                  ariaLabel={t('sidebar.composerGitBar.title')}
                  onChange={(composerGitBar) => void store.update({ composerGitBar })}
                />
              }
            />
          </SectionGroup>

          <EffortSliderSettings store={store} />
        </>
      ) : null}

      <SectionGroup title={t('version.group')}>
        <SettingRow
          title={t('version.current.title', { version })}
          description={t('version.current.desc', {
            engine: DSH_ENGINE_RANGE,
            schema: schemaVersion,
          })}
          testId="dsh-pui-row-version"
          control={
            <Button
              variant="outline"
              size="sm"
              disabled={checkingUpdate}
              testId="dsh-pui-btn-check-updates"
              onClick={() => void store.checkForUpdates()}
            >
              {checkingUpdate ? t('version.check.checking') : t('version.check.button')}
            </Button>
          }
        >
          {updateCheck ? (
            <div className="dsh-pui-version-status" data-testid="dsh-pui-version-status" role="status">
              {updateCheck.ok && !updateCheck.updateAvailable ? (
                <div className="dsh-pui-version-status-row">
                  <span>{t('version.check.upToDate', { version: updateCheck.currentVersion })}</span>
                  <a
                    className="dsh-pui-version-link"
                    href={sanitizeHttpsUrl(updateCheck.releaseUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {t('version.check.openRelease')}
                  </a>
                </div>
              ) : updateCheck.ok && updateCheck.updateAvailable && updateCheck.latestVersion ? (
                <>
                  <div className="dsh-pui-version-status-row">
                    <span>
                      {t('version.check.available', {
                        latest: updateCheck.latestVersion,
                        version: updateCheck.currentVersion,
                      })}
                    </span>
                    <a
                      className="dsh-pui-version-link"
                      href={sanitizeHttpsUrl(updateCheck.releaseUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {t('version.check.openRelease')}
                    </a>
                  </div>
                  <div>{t('version.check.upgradeHint', { latest: updateCheck.latestVersion })}</div>
                  {updateCheck.publishedAt ? (
                    <div className="dsh-pui-version-published" data-testid="dsh-pui-version-published">
                      {t('version.check.publishedAt', { date: updateCheck.publishedAt.slice(0, 10) })}
                    </div>
                  ) : null}
                  {updateCheck.cliUpgradeCommand ? (
                    <>
                      <code className="dsh-pui-version-code">{updateCheck.cliUpgradeCommand}</code>
                      <div className="dsh-pui-version-status-row">
                        <Button
                          variant="ghost"
                          size="sm"
                          testId="dsh-pui-btn-copy-upgrade"
                          onClick={() => {
                            try {
                              void window.navigator?.clipboard?.writeText(updateCheck.cliUpgradeCommand ?? '');
                              setCopiedUpgrade(true);
                            } catch {
                              // Ignore clipboard restrictions inside sandboxed frames.
                            }
                          }}
                        >
                          {copiedUpgrade ? t('version.check.copied') : t('version.check.copyCli')}
                        </Button>
                        {updateCheck.tarballUrl ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            testId="dsh-pui-btn-copy-tarball"
                            onClick={() => {
                              try {
                                void window.navigator?.clipboard?.writeText(updateCheck.tarballUrl ?? '');
                                setCopiedTarball(true);
                              } catch {
                                // Ignore clipboard restrictions inside sandboxed frames.
                              }
                            }}
                          >
                            {copiedTarball ? t('version.check.copied') : t('version.check.copyTarball')}
                          </Button>
                        ) : null}
                      </div>
                    </>
                  ) : null}
                </>
              ) : (
                <div className="dsh-pui-version-status-row">
                  <span>
                    {t('version.check.error', {
                      detail: updateCheck.error ?? updateCheck.code,
                    })}
                  </span>
                  <a
                    className="dsh-pui-version-link"
                    href={sanitizeHttpsUrl(updateCheck.releaseUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {t('version.check.releasesLink')}
                  </a>
                </div>
              )}
            </div>
          ) : null}
        </SettingRow>
      </SectionGroup>
    </SettingsPage>
  );
}
