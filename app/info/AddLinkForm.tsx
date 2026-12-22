"use client";

import { useActionState } from "react";
import { addLink, type AddLinkState } from "./actions";

const field =
  "w-full border border-[var(--color-faint)] bg-transparent px-3 py-2 text-base text-[var(--color-ink)] placeholder:text-[var(--color-dim)] focus-visible:border-[var(--color-ink)] focus-visible:outline-none";

export default function AddLinkForm() {
  const [state, action, pending] = useActionState<AddLinkState, FormData>(addLink, {});

  return (
    <form action={action} className="flex flex-col gap-3">
      <label className="flex flex-col gap-1 text-sm text-[var(--color-dim)]">
        Adresa
        <input
          name="url"
          type="text"
          inputMode="url"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          required
          maxLength={2000}
          placeholder="https://…"
          defaultValue={state.url}
          className={field}
        />
      </label>
      <label className="flex flex-col gap-1 text-sm text-[var(--color-dim)]">
        Název (nepovinný)
        <input
          name="title"
          type="text"
          maxLength={100}
          defaultValue={state.title}
          className={field}
        />
      </label>
      <button
        type="submit"
        disabled={pending}
        className="cursor-pointer border border-[var(--color-ink)] px-4 py-2 text-sm transition-colors hover:bg-[var(--color-ink)] hover:text-[var(--color-void)] disabled:cursor-default disabled:opacity-50 sm:self-start"
      >
        {pending ? "Ukládám…" : "Přidat odkaz"}
      </button>
      <p role="alert" className="text-sm empty:hidden">
        {state.error}
      </p>
    </form>
  );
}
