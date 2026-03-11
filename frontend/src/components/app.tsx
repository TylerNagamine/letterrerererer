import {
  createEffect,
  createMemo,
  createResource,
  createSignal,
  For,
} from "solid-js";
import { makePersisted } from "@solid-primitives/storage";

import { ScriptCleaner } from "./scriptCleaner";
import {
  LoadRegexes,
  LoadScript,
  OpenFileDialong,
  SanitizeScript,
} from "../../bindings/changeme/scriptcleanerservice";
import { RegexConfig } from "../../bindings/changeme";
import { createStore } from "solid-js/store";

type WrapperObject = {
  script: string;
  regexes: RegexConfig[];
};
async function wrapper(obj: WrapperObject): Promise<string> {
  return await SanitizeScript(obj.script, obj.regexes);
}

export const App = () => {
  const [regex] = createResource(LoadRegexes);
  const [path, setPath] = createSignal<string | undefined>(undefined);
  const [script] = createResource(path, LoadScript);
  const [selectedRegexes, setSelectedRegexes] = makePersisted(
    createStore<Record<string, boolean>>({}),
    {
      name: "enabled-regexes",
      storage: localStorage,
    },
  );
  const [inputScript, setInputScript] = createSignal("");
  createEffect(() => {
    setInputScript(script() || "");
  });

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
        <button
          onClick={async () => {
            const path = await OpenFileDialong();

            if (path) {
              setPath(path);
            }
          }}
        >
          Load File
        </button>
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
