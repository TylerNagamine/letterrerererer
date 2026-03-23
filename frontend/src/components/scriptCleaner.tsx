import { Component, Show, createSignal } from "solid-js";
import { Clipboard } from "@wailsio/runtime";

export type ScriptCleanerProps = {
  class?: string;
  inputScript: string;
};

export const ScriptCleaner: Component<ScriptCleanerProps> = (props) => {
  const [copied, setCopied] = createSignal(false);

  const handleCopy = () => {
    Clipboard.SetText(props.inputScript);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <>
      <pre class={`output ${props.class}`}>
        {props.inputScript}
        <button class="copy" type="button" onClick={handleCopy}>
          Copy
        </button>
      </pre>
      <Show when={copied()}>
        <div class="toast">Copied!</div>
      </Show>
    </>
  );
};
