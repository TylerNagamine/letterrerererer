import {
  createEffect,
  createMemo,
  createResource,
  createSignal,
  onCleanup,
  onMount,
  For,
} from "solid-js";
import { createStore } from "solid-js/store";
import { makePersisted } from "@solid-primitives/storage";
import { Events } from "@wailsio/runtime";

import { ScriptCleaner } from "./scriptCleaner";
import {
  LoadRegexes,
  LoadScript,
  OpenFileDialong,
  SanitizeScript,
} from "../../bindings/changeme/scriptcleanerservice";
import { RegexConfig } from "../../bindings/changeme";

type WrapperObject = {
  script: string;
  regexes: RegexConfig[];
};
async function wrapper(obj: WrapperObject): Promise<string> {
  return await SanitizeScript(obj.script, obj.regexes);
}

export const App = () => {
  const [regex, { refetch }] = createResource(LoadRegexes);

  // const [path, setPath] = createSignal<string | undefined>(undefined);
  // const [script, { refetch: refetchText }] = createResource(path, LoadScript);
  const [inputScript, setInputScript] = createSignal("");
  const selectFile = async () => {
    const newPath = await OpenFileDialong();

    setInputScript((await LoadScript(newPath)) || "");
  };

  onMount(() => {
    const off = Events.On("ReloadConfiguration", refetch);
    const off2 = Events.On("OpenFileDialog", selectFile);

    onCleanup(() => {
      off();
      off2();
    });
  });

  const [selectedRegexes, setSelectedRegexes] = makePersisted(
    createStore<Record<string, boolean>>({}),
    {
      name: "enabled-regexes",
      storage: localStorage,
    },
  );

  const input = createMemo(() => {
    const filteredRegexes = (regex() || []).filter(
      (r) => !!selectedRegexes[r.name],
    );

    return {
      script: inputScript() || "",
      regexes: filteredRegexes,
    } satisfies WrapperObject;
  });

  const [sanitized] = createResource(input, wrapper);

  return (
    <div class="fill flex row">
      <div class="flex column split">
        <button onClick={selectFile}>Load File</button>
        <div class="filters">
          <For each={regex()}>
            {(item, idx) => {
              return (
                <label>
                  <input
                    type="checkbox"
                    name={item.name}
                    onChange={(e) =>
                      setSelectedRegexes(item.name, !selectedRegexes[item.name])
                    }
                    checked={selectedRegexes[item.name] || false}
                  />
                  {item.name}
                </label>
              );
            }}
          </For>
        </div>
        <textarea
          class="flex-1"
          onInput={(e) => setInputScript(e.currentTarget.value)}
          value={inputScript()}
        />
      </div>
      <div class="flex column split">
        <ScriptCleaner class="flex-1" inputScript={sanitized() || ""} />
      </div>
    </div>
  );
};
