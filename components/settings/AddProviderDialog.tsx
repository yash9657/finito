"use client";

/**
 * AddProviderDialog (Plan 2 §6) — create or edit/rotate an org LLM provider config.
 *
 * Masked key input (shown never again — only last-4 is kept, D-P3); base URL field for
 * ollama/custom with the D-P13 reachability note; default-model prefilled per provider.
 * "Test connection" uses the pre-save test mode and must pass before Save enables, with
 * "Save anyway" as a secondary action for offline setups.
 */

import * as React from "react";
import { FIREWORKS_MODEL_OPTIONS } from "@/lib/llm/fireworks-config";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  PROVIDER_META,
  PROVIDER_ORDER,
} from "@/components/settings/providerMeta";
import { cn } from "@/lib/utils";
import type { OrgModelConfigPublic, ProviderIdValue } from "@/lib/types";

const INPUT =
  "field-control";

type TestState =
  | { kind: "idle" }
  | { kind: "testing" }
  | { kind: "ok"; modelUsed?: string }
  | { kind: "fail"; error?: string };

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editing: OrgModelConfigPublic | null;
  onSaved: () => void;
}

export default function AddProviderDialog({
  open,
  onOpenChange,
  editing,
  onSaved,
}: Props) {
  const [provider, setProvider] = React.useState<ProviderIdValue>("fireworks");
  const [displayName, setDisplayName] = React.useState("");
  const [apiKey, setApiKey] = React.useState("");
  const [baseUrl, setBaseUrl] = React.useState("");
  const [defaultModel, setDefaultModel] = React.useState(
    PROVIDER_META.fireworks.defaultModel,
  );
  const [isDefault, setIsDefault] = React.useState(false);
  const [test, setTest] = React.useState<TestState>({ kind: "idle" });
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const meta = PROVIDER_META[provider];
  const canTestSaved = Boolean(
    editing &&
    !apiKey &&
    baseUrl === (editing.base_url ?? "") &&
    defaultModel === editing.default_model,
  );
  const needsKeyForTest = Boolean(
    editing && meta.needsKey && !apiKey && !canTestSaved,
  );

  // Reset the form whenever the dialog opens (either fresh or prefilled from `editing`).
  React.useEffect(() => {
    if (!open) return;
    if (editing) {
      setProvider(editing.provider);
      setDisplayName(editing.display_name);
      setApiKey("");
      setBaseUrl(editing.base_url ?? "");
      setDefaultModel(editing.default_model);
      setIsDefault(editing.is_default);
    } else {
      setProvider("fireworks");
      setDisplayName("");
      setApiKey("");
      setBaseUrl("");
      setDefaultModel(PROVIDER_META.fireworks.defaultModel);
      setIsDefault(false);
    }
    setTest({ kind: "idle" });
    setError(null);
  }, [open, editing]);

  function onProviderChange(next: ProviderIdValue) {
    setProvider(next);
    setDefaultModel(PROVIDER_META[next].defaultModel);
    setTest({ kind: "idle" });
  }

  function invalidate() {
    setTest({ kind: "idle" });
  }

  async function runTest() {
    if (saving || test.kind === "testing") return;
    setTest({ kind: "testing" });
    setError(null);
    try {
      const res = await fetch(
        canTestSaved
          ? `/api/llm/configs/${editing!.id}/test`
          : "/api/llm/configs/new/test",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: AbortSignal.timeout(45_000),
          body: canTestSaved
            ? undefined
            : JSON.stringify({
                provider,
                api_key: apiKey || undefined,
                base_url: baseUrl || undefined,
                default_model: defaultModel,
              }),
        },
      );
      const body = (await res.json().catch(() => null)) as {
        ok?: boolean;
        modelUsed?: string;
        error?: string;
      } | null;
      if (res.ok && body?.ok)
        setTest({ kind: "ok", modelUsed: body.modelUsed });
      else setTest({ kind: "fail", error: body?.error });
    } catch {
      setTest({ kind: "fail", error: "Could not reach the server" });
    }
  }

  async function save() {
    if (saving || test.kind === "testing") return;
    setSaving(true);
    setError(null);
    try {
      const payload: Record<string, unknown> = {
        provider,
        display_name: displayName,
        default_model: defaultModel,
        is_default: isDefault,
      };
      if (apiKey) payload.api_key = apiKey;
      if (baseUrl) payload.base_url = baseUrl;

      const url = editing
        ? `/api/llm/configs/${editing.id}`
        : "/api/llm/configs";
      const method = editing ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(body?.error ?? "Failed to save provider");
      }
      onSaved();
      onOpenChange(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to save provider");
    } finally {
      setSaving(false);
    }
  }

  const canSave =
    displayName.trim().length > 0 &&
    defaultModel.trim().length > 0 &&
    (!meta.needsBaseUrl || baseUrl.trim().length > 0) &&
    // On create, keyed providers need a key; on edit, an unchanged key is fine.
    (editing ? true : !meta.needsKey || apiKey.trim().length > 0);

  const testPassed = test.kind === "ok";

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!saving && test.kind !== "testing") onOpenChange(next);
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {editing ? "Edit provider" : "Add provider"}
          </DialogTitle>
          <DialogDescription>
            Your API key is encrypted when saved. After that, only its last four
            characters are shown.
          </DialogDescription>
        </DialogHeader>

        <fieldset
          disabled={saving || test.kind === "testing"}
          className="mt-5 flex min-w-0 flex-col gap-4"
        >
          <Field label="Provider">
            <select
              value={provider}
              disabled={!!editing}
              onChange={(e) =>
                onProviderChange(e.target.value as ProviderIdValue)
              }
              className="field-control"
            >
              {PROVIDER_ORDER.map((p) => (
                <option key={p} value={p}>
                  {PROVIDER_META[p].label}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Display name">
            <input
              value={displayName}
              onChange={(e) => {
                setDisplayName(e.target.value);
                invalidate();
              }}
              placeholder="Fireworks, finance team"
              className={INPUT}
            />
          </Field>

          {(meta.needsKey || provider === "custom") && (
            <Field
              label={
                editing ? "New API key" : "API key"
              }
            >
              <input
                type="password"
                autoComplete="off"
                spellCheck={false}
                value={apiKey}
                onChange={(e) => {
                  setApiKey(e.target.value);
                  invalidate();
                }}
                placeholder={
                  editing ? "Leave blank to keep it" : "Your provider API key"
                }
                className={cn(INPUT, "figure")}
              />
            </Field>
          )}

          {meta.needsBaseUrl && (
            <Field label="Base URL">
              <input
                value={baseUrl}
                onChange={(e) => {
                  setBaseUrl(e.target.value);
                  invalidate();
                }}
                placeholder="http://localhost:11434"
                className={cn(INPUT, "figure")}
              />
              <p className="mt-1 text-[15px] text-muted">
                FinFlow&apos;s server has to be able to reach this address. It cannot
                reach your own computer.
              </p>
            </Field>
          )}

          <Field label="Default model">
            <input
              list={provider === "fireworks" ? "fireworks-models" : undefined}
              value={defaultModel}
              onChange={(e) => {
                setDefaultModel(e.target.value);
                invalidate();
              }}
              placeholder="Model ID"
              className={cn(INPUT, "figure")}
            />
          </Field>

          {provider === "fireworks" && (
            <>
              <datalist id="fireworks-models">
                {FIREWORKS_MODEL_OPTIONS.map((model) => (
                  <option key={model.id} value={model.id}>
                    {model.label}
                  </option>
                ))}
              </datalist>
              <p className="text-[15px] leading-5 text-muted">
                Pick one from the list or paste a model ID from your Fireworks
                account. It has to support tool use.
              </p>
            </>
          )}
          <label className="flex min-h-11 cursor-pointer items-center gap-3 text-[15px]">
            <input
              type="checkbox"
              checked={isDefault}
              onChange={(e) => setIsDefault(e.target.checked)}
              className="h-5 w-5 shrink-0 accent-[var(--accent)]"
            />
            Use it by default
          </label>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              onClick={runTest}
              disabled={test.kind === "testing" || !canSave || needsKeyForTest}
            >
              {test.kind === "testing" ? "Testing…" : "Test connection"}
            </Button>
            {test.kind === "ok" && (
              <span
                role="status"
                className="flex min-w-0 items-start gap-2 break-all text-[15px] text-accent"
              >
                Connected
                {test.modelUsed ? ` (${test.modelUsed})` : ""}
              </span>
            )}
            {test.kind === "fail" && (
              <span
                role="alert"
                className="flex min-w-0 items-start gap-2 break-words text-[15px] text-error"
              >
                {test.error ?? "Failed"}
              </span>
            )}
          </div>

          {needsKeyForTest && (
            <p className="text-[15px] leading-6 text-muted">
              To test a change before you save it, enter the API key again. You
              can also save first and test afterward.
            </p>
          )}
          {error && (
            <p role="alert" className="text-[15px] text-error">
              {error}
            </p>
          )}
        </fieldset>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={saving || test.kind === "testing"}
          >
            Cancel
          </Button>
          {testPassed ? (
            <Button
              variant="accent"
              onClick={save}
              disabled={!canSave || saving}
            >
              {saving ? "Saving…" : "Save provider"}
            </Button>
          ) : (
            <Button
              variant="outline"
              onClick={save}
              disabled={!canSave || saving || test.kind === "testing"}
            >
              {saving ? "Saving…" : "Save without testing"}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  const id = React.useId();
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-[15px] font-semibold">
        {label}
      </label>
      {React.Children.map(children, (child) =>
        React.isValidElement(child) &&
        ["input", "select", "textarea"].includes(child.type as string)
          ? React.cloneElement(child as React.ReactElement<{ id: string }>, {
              id,
            })
          : child,
      )}
    </div>
  );
}
