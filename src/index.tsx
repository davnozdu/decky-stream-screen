import {ButtonItem, PanelSection, PanelSectionRow, SliderField, ToggleField, staticClasses} from "@decky/ui";
import {callable, definePlugin} from "@decky/api";
import {useEffect, useState} from "react";
import {FaTv} from "react-icons/fa";

interface Settings {enabled: boolean; delay: number; full_power: boolean; panel_off: boolean;}
interface State {
  settings: Settings;
  streaming: boolean;
  client: string;
  dark: boolean;
  slept: boolean;
  boosted: boolean;
  charger: boolean;
  can_boost: boolean;
  error: string;
}

const getState = callable<[], State>("get_state");
const setSetting = callable<[key: string, value: unknown], State>("set_setting");
const wakeScreen = callable<[], State>("wake_screen");
const darkenScreen = callable<[], State>("darken_screen");

function status(state: State): string {
  if (!state.streaming) return "Стрима нет — экран работает как обычно";
  const who = state.client ? ` на «${state.client}»` : "";
  if (!state.settings.enabled) return `Идёт стрим${who}, автоматика выключена`;
  return `Идёт стрим${who}` + (state.slept ? ", экран выключен" : state.dark ? ", подсветка убавлена" : ", экран включён");
}

function Content() {
  const [state, setState] = useState<State | null>(null);

  useEffect(() => {
    let alive = true;
    const refresh = () => getState().then(s => alive && setState(s)).catch(() => {});
    refresh();
    const timer = setInterval(refresh, 2000);
    return () => { alive = false; clearInterval(timer); };
  }, []);

  if (!state) return <PanelSection><PanelSectionRow>Загрузка…</PanelSectionRow></PanelSection>;
  const set = (key: keyof Settings, value: unknown) => setSetting(key, value).then(setState);

  return (
    <>
      <PanelSection title="Состояние">
        <PanelSectionRow><div>{status(state)}</div></PanelSectionRow>
        {state.boosted && <PanelSectionRow><div>Полная мощность APU (на зарядке)</div></PanelSectionRow>}
        {state.streaming && (
          <PanelSectionRow>
            <ButtonItem layout="below" onClick={() => (state.dark ? wakeScreen() : darkenScreen()).then(setState)}>
              {state.dark ? "Включить экран" : "Выключить экран"}
            </ButtonItem>
          </PanelSectionRow>
        )}
        {state.error && <PanelSectionRow><div style={{opacity: 0.6, fontSize: "0.8em"}}>{state.error}</div></PanelSectionRow>}
      </PanelSection>
      <PanelSection title="Настройки">
        <PanelSectionRow>
          <ToggleField label="Гасить экран во время стрима"
            description="Steam Link, Remote Play: экран выключается, когда к приставке подключается клиент, и включается после"
            checked={state.settings.enabled} onChange={v => set("enabled", v)}/>
        </PanelSectionRow>
        <PanelSectionRow>
          <ToggleField label="Выключать экран полностью"
            description="Панель отключается через gamescope. Если выключить — только убавляется подсветка"
            checked={state.settings.panel_off} onChange={v => set("panel_off", v)}/>
        </PanelSectionRow>
        <PanelSectionRow>
          <SliderField label="Задержка перед выключением, с" value={state.settings.delay}
            min={0} max={30} step={1} showValue onChange={v => set("delay", v)}/>
        </PanelSectionRow>
        {state.can_boost && (
          <PanelSectionRow>
            <ToggleField label="Полная мощность на зарядке"
              description="Пока идёт стрим и приставка на зарядке, лимит мощности APU поднимается до заводского; после стрима возвращается прежний"
              checked={state.settings.full_power} onChange={v => set("full_power", v)}/>
          </PanelSectionRow>
        )}
      </PanelSection>
    </>
  );
}

export default definePlugin(() => ({
  name: "Stream Screen",
  titleView: <div className={staticClasses.Title}>Stream Screen</div>,
  content: <Content/>,
  icon: <FaTv/>,
}));
