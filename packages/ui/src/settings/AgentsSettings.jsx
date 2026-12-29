import React from "react";
import dayjs from "../helpers/dates";
import { Bot, Check, Loader2, Plus, RotateCw, Trash2, X } from "lucide-react";
import { Badge, Button, CountBadge, SegmentedControl, Textarea, Tooltip, toast, userDisplayName } from "@/ui";
import { Link } from "react-router";
import { t, tn, tx } from "@/i18n";

import api from "../helpers/api";
import cacheHelper from "../helpers/cache";
import modelsUtils from "../helpers/models";
import utils from "../helpers/utils";
import confirmDialog from "../helpers/confirm";
import CopyField from "../forms/CopyField";
import { EmptyState } from "../layout/EmptyState";
import { FormRow, Modal, Spacer } from "../modals/Modal";
import { AgentKeyCreatedModal, NewAgentKeyModal } from "./AgentKeyModals";
import { RowMenu, SettingsCell, SettingsPage, SettingsRow, SettingsSkeleton, SettingsTable } from "./SettingsLayout";
import UpgradeNotice from "../license/UpgradeNotice";
import { isFeatureEnabled } from "../license/upgrade";
import { useShell } from "../shell/useShell";

// Settings › AI agents (Pro): agent keys of the MCP server, actions waiting for a human approval, agent activity

// The server stores its documents with created_date; the legacy agent store used created_at
const dateOf = (doc) => doc.created_at || doc.created_date;

const When = ({ date, fallback = "—" }) =>
  date ? (
    <Tooltip label={dayjs(date).format(t("dddd, MMMM Do YYYY, HH:mm:ss"))}>
      <span>{dayjs(date).fromNow()}</span>
    </Tooltip>
  ) : (
    <span className="text-disabled">{fallback}</span>
  );

// Parameters of a tool call or of an action, as JSON
const JsonPreview = ({ data }) => {
  if (!data || (typeof data === "object" && Object.keys(data).length === 0)) {
    return null;
  }
  return (
    <pre className="m-0 mt-1 max-h-24 max-w-[320px] overflow-auto rounded bg-sidebar px-2 py-1 font-mono text-2xs leading-4 text-subtle">
      {JSON.stringify(data, null, 2)}
    </pre>
  );
};

// The MCP endpoint is under the same mount path as the app: absolute url for the clients
const absoluteUrl = (url) => (url && url.startsWith("/") ? `${window.location.origin}${url}` : url || "");

// Agent keys ----------------------------------------------------------------------------------------

const modelsLabel = (key) => {
  const models = key.models || [];
  if (models.includes("*")) {
    return t("All the models");
  }
  return models.map((slug) => cacheHelper.getModelHumanName(slug)).join(", ") || t("No model");
};

const AgentKeys = ({ keys, onRevoke }) => {
  if (keys.length === 0) {
    return (
      <EmptyState
        icon={Bot}
        title={t("No agent key yet")}
        description={t(
          "Create a key to connect an AI agent (Claude, Cursor, your own agent…) to this admin panel through its MCP server."
        )}
      />
    );
  }
  return (
    <SettingsTable
      columns={[
        { label: t("Name") },
        { label: t("Access") },
        { label: t("Last used") },
        { label: t("Expires") },
        { label: t("Actions"), srOnly: true, className: "w-11" },
      ]}
    >
      {keys.map((key) => {
        const expired = key.expires_at && dayjs(key.expires_at).isBefore(dayjs());
        return (
          <SettingsRow key={key._id}>
            <SettingsCell>
              <div className="font-medium text-foreground">{key.name}</div>
              <div className="text-xs text-muted">
                {key.created_by
                  ? tx("Created {when} by {name}", {
                      when: <When date={key.created_date} />,
                      name: userDisplayName(key.created_by),
                    })
                  : tx("Created {when}", { when: <When date={key.created_date} /> })}
              </div>
            </SettingsCell>
            <SettingsCell className="text-secondary">
              <div className="max-w-[220px] truncate" title={modelsLabel(key)}>
                {modelsLabel(key)}
              </div>
              <div className="text-xs text-muted">
                {key.can_write ? t("Read and propose actions") : t("Read only")}
                {key.can_query && ` · ${t("Free queries")}`}
              </div>
            </SettingsCell>
            <SettingsCell className="text-secondary">
              <When date={key.last_used_at} fallback={t("Never")} />
            </SettingsCell>
            <SettingsCell className="text-secondary">
              {expired ? <Badge>{t("Expired")}</Badge> : <When date={key.expires_at} fallback={t("Never")} />}
            </SettingsCell>
            <SettingsCell className="text-end">
              <RowMenu
                label={t("Actions for {name}", { name: key.name })}
                items={[{ label: t("Revoke"), icon: Trash2, danger: true, onSelect: () => onRevoke(key) }]}
              />
            </SettingsCell>
          </SettingsRow>
        );
      })}
    </SettingsTable>
  );
};

// Pending approvals -----------------------------------------------------------------------------------

// Same right as running the action by hand
const canApprove = (request) => {
  const modelUI = cacheHelper.getModelUI(request.model);
  const actions = modelUI && modelUI.can_use_actions ? modelUI.can_use_actions : [];
  return actions.includes("*") || actions.includes(request.action_code);
};

// The records a request is about, by their name (the reference fields of the model), linked to their page
const RequestItems = ({ request }) => {
  const ids = request.item_ids || [];
  if (ids.length === 0) {
    return null;
  }
  const items = request.items && request.items.length ? request.items : ids.slice(0, 3).map((id) => ({ id: String(id), label: String(id) }));
  const shown = items.slice(0, 3);
  const known = !!cacheHelper.getModelConfig(request.model);
  return (
    <>
      {shown.map((item, index) => (
        <React.Fragment key={item.id}>
          {index > 0 && ", "}
          {known ? (
            <Link
              to={modelsUtils.getModelItemPath(request.model, item.id)}
              className="text-secondary no-underline hover:text-primary-hover hover:underline"
            >
              {item.label}
            </Link>
          ) : (
            item.label
          )}
        </React.Fragment>
      ))}
      {ids.length > shown.length && (
        <span> {tn("and {count} more", "and {count} more", ids.length - shown.length)}</span>
      )}
    </>
  );
};

// Reason of a rejection (optional), sent back to the agent
const RejectModal = ({ request, closeFn, onConfirm }) => {
  const [reason, setReason] = React.useState("");
  return (
    <Modal
      size="sm"
      title={t("Reject the request")}
      description={t("“{action}” will not run. The agent is told so.", {
        action: request.action_label || request.action_code,
      })}
      onClose={closeFn}
      onSubmit={(e) => {
        e.preventDefault();
        onConfirm(reason);
      }}
      footer={
        <>
          <Spacer />
          <Button onClick={closeFn}>{t("Cancel")}</Button>
          <Button type="submit" variant="dangerSolid">
            {t("Reject")}
          </Button>
        </>
      }
    >
      <FormRow label={t("Reason (optional)")} htmlFor="reject-reason" className="pb-2">
        <Textarea id="reject-reason" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} />
      </FormRow>
    </Modal>
  );
};

const AgentRequests = ({ requests, processing, onApprove, onReject }) => {
  if (requests.length === 0) {
    return (
      <EmptyState
        icon={Check}
        title={t("No pending request")}
        description={t("When an agent asks to run an action, it waits here until someone approves or rejects it.")}
      />
    );
  }
  return (
    <ul className="m-0 flex list-none flex-col gap-3 p-0">
      {requests.map((request) => {
        const allowed = canApprove(request);
        const busy = processing === request._id;
        const hasItems = (request.item_ids || []).length > 0;
        return (
          <li key={request._id} className="rounded-lg border border-solid border-border">
            <div className="flex items-start gap-3 p-3.5">
              <span className="flex size-7 shrink-0 items-center justify-center rounded bg-primary-soft text-primary">
                <Bot className="size-4" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium text-foreground">
                  <span className="font-normal text-muted">
                    {tx("{agent} wants to run {action}", {
                      agent: (
                        <span className="font-medium text-foreground">
                          {request.agent && request.agent.name ? request.agent.name : t("Unknown agent")}
                        </span>
                      ),
                      action: (
                        <span className="font-medium text-foreground">
                          {request.action_label || request.action_code}
                        </span>
                      ),
                    })}
                  </span>
                </div>
                {/* What the action is about: the model, then the records by their name */}
                <div className="mt-0.5 text-xs text-muted">
                  {cacheHelper.getModelHumanName(request.model)}
                  {hasItems && " · "}
                  <RequestItems request={request} />
                  {" · "}
                  <When date={dateOf(request)} />
                </div>
                <JsonPreview data={request.data} />
              </div>
              <span className="shrink-0 whitespace-nowrap rounded-sm border border-solid border-border px-1.5 py-0.5 text-xs text-warning max-sm:hidden">
                {t("Waiting for approval")}
              </span>
            </div>
            <div className="flex items-center justify-end gap-2 border-0 border-t border-solid border-border bg-sidebar px-3.5 py-2.5">
              <Tooltip label={allowed ? "" : t("Your role does not allow you to run this action")}>
                <span className="inline-flex gap-2">
                  <Button size="sm" disabled={!allowed || busy} onClick={() => onReject(request)}>
                    <X aria-hidden="true" />
                    {t("Reject")}
                  </Button>
                  <Button variant="primary" size="sm" disabled={!allowed || busy} onClick={() => onApprove(request)}>
                    {busy ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Check aria-hidden="true" />}
                    {t("Approve")}
                  </Button>
                </span>
              </Tooltip>
            </div>
          </li>
        );
      })}
    </ul>
  );
};

// Agent activity --------------------------------------------------------------------------------------

const AgentLogs = ({ logs }) => {
  if (logs.length === 0) {
    return (
      <EmptyState
        icon={Bot}
        title={t("No agent activity yet")}
        description={t("Every call of an agent is logged here.")}
      />
    );
  }
  return (
    <SettingsTable
      columns={[
        { label: t("When") },
        { label: t("Agent") },
        { label: t("Tool") },
        { label: t("Model") },
        { label: t("Result") },
        { label: t("Duration"), className: "text-end" },
      ]}
    >
      {logs.map((log) => (
        <SettingsRow key={log._id}>
          <SettingsCell className="py-2 text-secondary">
            <When date={dateOf(log)} />
          </SettingsCell>
          <SettingsCell className="py-2 text-secondary">{log.agent && log.agent.name ? log.agent.name : "—"}</SettingsCell>
          <SettingsCell className="py-2">
            <span className="font-mono text-xs text-foreground">{log.tool}</span>
            <JsonPreview data={log.params} />
          </SettingsCell>
          <SettingsCell className="py-2 text-secondary">
            {log.model ? cacheHelper.getModelHumanName(log.model) : "—"}
          </SettingsCell>
          <SettingsCell className="py-2">
            {log.success ? (
              <span className="text-xs text-success">{t("Success")}</span>
            ) : (
              <Tooltip label={log.error || t("Error")}>
                <span className="cursor-help text-xs text-danger-text underline decoration-dotted underline-offset-2">
                  {t("Error")}
                </span>
              </Tooltip>
            )}
          </SettingsCell>
          <SettingsCell className="py-2 text-end text-xs tabular-nums text-muted">
            {typeof log.duration_ms === "number" ? `${log.duration_ms} ms` : "—"}
          </SettingsCell>
        </SettingsRow>
      ))}
    </SettingsTable>
  );
};

// Page ------------------------------------------------------------------------------------------------

const AgentsSettings = () => {
  const shell = useShell();
  const enabled = isFeatureEnabled(shell.license, "agents");
  const features = cacheHelper.get("features") || {};
  const [tab, setTab] = React.useState("keys");
  const [keys, setKeys] = React.useState(null);
  const [mcpUrl, setMcpUrl] = React.useState("");
  const [requests, setRequests] = React.useState(null);
  const [logs, setLogs] = React.useState(null);
  const [newKey, setNewKey] = React.useState(false);
  const [created, setCreated] = React.useState(null);
  const [processing, setProcessing] = React.useState(null);
  const [rejecting, setRejecting] = React.useState(null);

  const onError = (e) => toast.error(utils.getErrorMessage(e));

  const loadKeys = () =>
    api
      .get("/app/agents")
      .then(({ agents, mcp_url }) => {
        setKeys(agents || []);
        setMcpUrl(absoluteUrl(mcp_url));
      })
      .catch((e) => {
        setKeys([]);
        onError(e);
      });

  const loadRequests = () =>
    api
      .get("/agent_requests", { params: { status: "pending", limit: 50 } })
      .then(({ list }) => setRequests(list || []))
      .catch((e) => {
        setRequests([]);
        onError(e);
      });

  const loadLogs = () =>
    api
      .get("/agent_logs", { params: { limit: 100 } })
      .then(({ list }) => setLogs(list || []))
      .catch((e) => {
        setLogs([]);
        onError(e);
      });

  const reload = () => {
    loadKeys();
    loadRequests();
    loadLogs();
  };

  React.useEffect(() => {
    if (enabled) {
      reload();
    }
  }, [enabled]);

  const revoke = async (key) => {
    const confirmed = await confirmDialog({
      title: t("Revoke the agent key"),
      message: t("The agent using “{name}” loses its access at once. This cannot be undone.", { name: key.name }),
      confirmLabel: t("Revoke"),
      isDanger: true,
    });
    if (confirmed) {
      api
        .delete(`/app/agents/${key._id}`)
        .then(() => {
          toast.success(t("The agent key has been revoked"));
          loadKeys();
        })
        .catch(onError);
    }
  };

  const decide = (request, decision, body) => {
    setProcessing(request._id);
    return api
      .post(`/models/${request.model}/agent_requests/${request._id}/${decision}`, body)
      .then((response) => {
        if (decision === "approve") {
          // The list of the model changed
          cacheHelper.remove(`state_copy_${request.model}`);
          const updated = response && response.request ? response.request : {};
          if (updated.status === "failed") {
            toast.error(
              t("The action has been approved but failed: {error}", { error: updated.error || t("unknown error") })
            );
          } else {
            toast.success(t("The action has been run"));
          }
        } else {
          toast.success(t("The request has been rejected"));
        }
      })
      .catch(onError)
      .finally(() => {
        setProcessing(null);
        loadRequests();
        loadLogs();
      });
  };

  const approve = async (request) => {
    const count = (request.item_ids || []).length;
    const confirmed = await confirmDialog({
      title: t("Approve this action?"),
      message: tn(
        "“{action}” will run now on {count} item, on behalf of the agent “{agent}”.",
        "“{action}” will run now on {count} items, on behalf of the agent “{agent}”.",
        count,
        {
          action: request.action_label || request.action_code,
          agent: request.agent && request.agent.name ? request.agent.name : t("unknown"),
        }
      ),
      confirmLabel: t("Approve and run"),
    });
    if (confirmed) {
      decide(request, "approve", {});
    }
  };

  if (!enabled) {
    return (
      <SettingsPage
        title={t("AI agents")}
        description={t("Let your AI agents work in this admin panel, under your control.")}
      >
        <UpgradeNotice feature="agents">
          <ul className="m-0 flex list-disc flex-col gap-1 ps-4">
            <li>
              {t("An MCP server mounted next to this admin panel: nothing to host, no data sent to a third party.")}
            </li>
            <li>{t("Agent keys limited to some models, read only or not, revocable at once.")}</li>
            <li>{t("Actions asked by an agent wait for the approval of a human.")}</li>
            <li>{t("A log of every call made by an agent.")}</li>
          </ul>
        </UpgradeNotice>
      </SettingsPage>
    );
  }

  const pendingCount = requests ? requests.length : 0;
  const tabs = [
    { value: "keys", label: t("Agent keys") },
    {
      value: "requests",
      label: (
        <span className="inline-flex items-center gap-1.5">
          {t("Pending approvals")} {pendingCount > 0 && <CountBadge>{pendingCount}</CountBadge>}
        </span>
      ),
    },
    { value: "logs", label: t("Activity") },
  ];
  const loading = (tab === "keys" && !keys) || (tab === "requests" && !requests) || (tab === "logs" && !logs);

  return (
    <SettingsPage
      title={t("AI agents")}
      description={t(
        "Agents connect to the MCP server of this admin panel with a key. They see what their key allows, and a human approves the actions they ask to run."
      )}
      actions={
        <>
          <Button onClick={reload} aria-label={t("Refresh")}>
            <RotateCw aria-hidden="true" />
            {t("Refresh")}
          </Button>
          <Button variant="primary" onClick={() => setNewKey(true)}>
            <Plus aria-hidden="true" />
            {t("New agent key")}
          </Button>
        </>
      }
    >
      {features.mcp === false && (
        <div className="mb-4 rounded-md border border-solid border-border bg-sidebar px-3 py-2 text-sm text-subtle">
          {t("The MCP server is not available on this installation.")}
        </div>
      )}
      {mcpUrl && (
        <FormRow label={t("MCP endpoint")} className="mb-6">
          <CopyField value={mcpUrl} label={t("the MCP endpoint")} />
        </FormRow>
      )}
      <SegmentedControl aria-label={t("Section")} className="mb-4" value={tab} onChange={setTab} options={tabs} />
      {loading && <SettingsSkeleton />}
      {!loading && tab === "keys" && <AgentKeys keys={keys} onRevoke={revoke} />}
      {!loading && tab === "requests" && features.agent_store === false && (
        <EmptyState
          icon={Bot}
          title={t("Approvals are not available")}
          description={t(
            "This installation has no agent store: agents can read the data but cannot ask to run actions."
          )}
        />
      )}
      {!loading && tab === "requests" && features.agent_store !== false && (
        <AgentRequests requests={requests} processing={processing} onApprove={approve} onReject={setRejecting} />
      )}
      {!loading && tab === "logs" && <AgentLogs logs={logs} />}

      {newKey && (
        <NewAgentKeyModal
          closeFn={() => setNewKey(false)}
          onCreated={(response) => {
            setNewKey(false);
            setCreated(response);
            loadKeys();
          }}
        />
      )}
      {created && <AgentKeyCreatedModal created={created} mcpUrl={mcpUrl} closeFn={() => setCreated(null)} />}
      {rejecting && (
        <RejectModal
          request={rejecting}
          closeFn={() => setRejecting(null)}
          onConfirm={(reason) => {
            const request = rejecting;
            setRejecting(null);
            decide(request, "reject", { reason });
          }}
        />
      )}
    </SettingsPage>
  );
};

export default AgentsSettings;
