import React from "react";
import { AlertTriangle, Loader2 } from "lucide-react";
import { Button, Checkbox, Input, NativeSelect, SegmentedControl } from "@/ui";
import { msg, t, tx } from "@/i18n";

import api from "../helpers/api";
import cacheHelper from "../helpers/cache";
import utils from "../helpers/utils";
import CopyField from "../forms/CopyField";
import { FormRow, Modal, ModalError, Spacer } from "../modals/Modal";
import { MCP_SERVER_NAME } from "../brand";

const expirations = [
  { value: "30", label: msg("30 days") },
  { value: "90", label: msg("90 days") },
  { value: "365", label: msg("1 year") },
  { value: "", label: msg("Never") },
];

// New agent key: name, models it can reach, read only or not, expiration; onCreated({ agent, token })
export const NewAgentKeyModal = ({ closeFn, onCreated }) => {
  const models = cacheHelper.get("models") || [];
  const [name, setName] = React.useState("");
  const [scope, setScope] = React.useState("all"); // "all" | "selected"
  const [selected, setSelected] = React.useState([]);
  const [canWrite, setCanWrite] = React.useState(false);
  // Free read-only queries on the whole database: only offered with all the models
  const [canQuery, setCanQuery] = React.useState(false);
  const [expiresIn, setExpiresIn] = React.useState("90");
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState("");

  const toggle = (slug) => setSelected(selected.includes(slug) ? selected.filter((s) => s !== slug) : [...selected, slug]);

  const submit = (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    api
      .post("/app/agents", {
        agent: {
          name,
          models: scope === "all" ? ["*"] : selected,
          can_write: canWrite,
          can_query: scope === "all" && canQuery,
          expires_in_days: expiresIn ? parseInt(expiresIn, 10) : null,
        },
      })
      .then((response) => onCreated(response))
      .catch((e) => {
        setSaving(false);
        if (e && e.response && e.response.status === 402) {
          closeFn();
          return;
        }
        setError(utils.getErrorMessage(e));
      });
  };

  const valid = !!name.trim() && (scope === "all" || selected.length > 0);

  return (
    <Modal
      title={t("New agent key")}
      description={t(
        "A key lets one AI agent reach this admin panel through its MCP server. Create one key per agent, so each can be revoked on its own."
      )}
      onClose={closeFn}
      onSubmit={submit}
      footer={
        <>
          <Spacer />
          <Button onClick={closeFn}>{t("Cancel")}</Button>
          <Button type="submit" variant="primary" disabled={saving || !valid}>
            {saving && <Loader2 className="animate-spin" aria-hidden="true" />}
            {t("Create the key")}
          </Button>
        </>
      }
    >
      <ModalError>{error}</ModalError>
      <div className="flex flex-col gap-4 pb-2">
        <FormRow label={t("Name")} htmlFor="agent-name" hint={t("Shown in the approvals and in the agent activity.")}>
          <Input
            id="agent-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t("ex: Support assistant")}
            required
          />
        </FormRow>
        <FormRow label={t("Models")}>
          <SegmentedControl
            aria-label={t("Models")}
            value={scope}
            onChange={setScope}
            options={[
              { value: "all", label: t("All the models") },
              { value: "selected", label: t("Only some of them") },
            ]}
          />
          {scope === "selected" && (
            <div className="mt-1 grid max-h-44 grid-cols-2 gap-x-3 overflow-auto rounded border border-solid border-border p-1 max-sm:grid-cols-1">
              {models.map((model) => (
                <label
                  key={model.slug}
                  className="flex h-8 cursor-pointer items-center gap-2 rounded-md px-2 text-sm text-foreground hover:bg-hover"
                >
                  <Checkbox checked={selected.includes(model.slug)} onCheckedChange={() => toggle(model.slug)} />
                  <span className="truncate">{cacheHelper.getModelHumanName(model.slug)}</span>
                </label>
              ))}
            </div>
          )}
        </FormRow>
        <FormRow
          label={t("Access")}
          hint={
            canWrite
              ? t(
                  "The agent reads the data and can ask to run your actions: a human approves each action before it runs. It never edits a record itself."
                )
              : t("The agent can only read the data.")
          }
        >
          <SegmentedControl
            aria-label={t("Access")}
            value={canWrite ? "write" : "read"}
            onChange={(value) => setCanWrite(value === "write")}
            options={[
              { value: "read", label: t("Read only") },
              { value: "write", label: t("Read and propose actions") },
            ]}
          />
        </FormRow>
        {scope === "all" && (
          <FormRow
            label={t("Free queries")}
            hint={t(
              "The agent writes its own read-only queries (SQL, or an aggregation pipeline with MongoDB): joins and totals in one query. It can read every table and every column of your database, not only your models."
            )}
          >
            <label className="flex h-8 cursor-pointer items-center gap-2 text-sm text-foreground">
              <Checkbox checked={canQuery} onCheckedChange={(checked) => setCanQuery(checked === true)} />
              {t("Allow free read-only queries")}
            </label>
          </FormRow>
        )}
        <FormRow label={t("Expiration")} htmlFor="agent-expiration">
          <NativeSelect id="agent-expiration" className="self-start" value={expiresIn} onChange={(e) => setExpiresIn(e.target.value)}>
            {expirations.map((option) => (
              <option key={option.value} value={option.value}>
                {t(option.label)}
              </option>
            ))}
          </NativeSelect>
        </FormRow>
      </div>
    </Modal>
  );
};

// Ready-to-paste configuration of the MCP clients
const mcpSnippets = (mcpUrl, token) => {
  const authorization = `Bearer ${token}`;
  return [
    {
      value: "json",
      label: "Cursor, Windsurf, VS Code",
      hint: t("Add this to the MCP settings of your editor (ex: {path}).", { path: "~/.cursor/mcp.json" }),
      content: JSON.stringify(
        { mcpServers: { [MCP_SERVER_NAME]: { url: mcpUrl, headers: { Authorization: authorization } } } },
        null,
        2
      ),
    },
    {
      value: "claude_code",
      label: "Claude Code",
      hint: t("Run this command in your terminal."),
      content: `claude mcp add --transport http ${MCP_SERVER_NAME} ${mcpUrl} --header "Authorization: ${authorization}"`,
    },
    {
      value: "claude_desktop",
      label: "Claude Desktop",
      hint: t("Add this to {file} (it uses the {bridge} bridge).", {
        file: "claude_desktop_config.json",
        bridge: "mcp-remote",
      }),
      content: JSON.stringify(
        {
          mcpServers: {
            [MCP_SERVER_NAME]: {
              command: "npx",
              args: ["-y", "mcp-remote", mcpUrl, "--header", `Authorization: ${authorization}`],
            },
          },
        },
        null,
        2
      ),
    },
  ];
};

// The key has just been created: its token is shown once, with the configuration to paste in an MCP client
// created: { agent, token }
export const AgentKeyCreatedModal = ({ created, mcpUrl, closeFn }) => {
  const snippets = mcpSnippets(mcpUrl, created.token);
  const [client, setClient] = React.useState(snippets[0].value);
  const snippet = snippets.find((s) => s.value === client);

  return (
    <Modal
      size="lg"
      title={t("Agent key created: {name}", { name: created.agent.name })}
      onClose={closeFn}
      footer={
        <>
          <Spacer />
          <Button variant="primary" onClick={closeFn}>
            {t("I have copied the token")}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4 pb-2">
        <div className="flex gap-2 rounded-md border border-solid border-warning/40 bg-warning/10 px-3 py-2 text-sm text-foreground">
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden="true" />
          <span>
            {tx(
              "This token is shown {once}: only its hash is stored. Copy it now and keep it in a safe place.",
              { once: <b className="font-medium">{t("only once")}</b> }
            )}
          </span>
        </div>
        <FormRow label={t("Agent token")}>
          <CopyField value={created.token} label={t("the agent token")} />
        </FormRow>
        <FormRow label={t("MCP endpoint")}>
          <CopyField value={mcpUrl} label={t("the MCP endpoint")} />
        </FormRow>
        <FormRow label={t("Connect your agent")} hint={snippet.hint}>
          <SegmentedControl
            aria-label={t("MCP client")}
            value={client}
            onChange={setClient}
            options={snippets.map(({ value, label }) => ({ value, label }))}
          />
          <CopyField multiline value={snippet.content} label={t("the configuration")} className="mt-1" />
        </FormRow>
      </div>
    </Modal>
  );
};
