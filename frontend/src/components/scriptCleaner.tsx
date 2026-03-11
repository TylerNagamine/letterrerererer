import { Component, createMemo, createResource } from "solid-js";
import { Clipboard } from "@wailsio/runtime";

async function cleanScript(input: {
  input: string;
  regexp: RegExp[];
}): Promise<string> {
  let output = input.input;
  for (const reg of input.regexp) {
    output = output.replaceAll(reg, "");
  }
  return output;
}

export type ScriptCleanerProps = {
  class?: string;
  inputScript: string;
};

export const ScriptCleaner: Component<ScriptCleanerProps> = (props) => {
  return (
    <pre class={`output ${props.class}`}>
      {props.inputScript}
      <button
        class="copy"
        type="button"
        onClick={() => Clipboard.SetText(props.inputScript)}
      >
        Copy
      </button>
    </pre>
  );
};
