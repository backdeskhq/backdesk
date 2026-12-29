import React from "react";
import { Loader2 } from "lucide-react";
import { Button, Input } from "@/ui";

import api from "../helpers/api";
import cacheHelper from "../helpers/cache";
import modelsUtils from "../helpers/models";
import utils from "../helpers/utils";
import { FormRow, Modal, ModalError, Spacer } from "./Modal";

// Asks the person signed in to confirm who they are, then gives the value of a masked field of one
// record (fields declared `access: 'reveal'`). method: "password", or "code" (a sign-in code sent by
// email, for an account without password). onReveal(value) receives the value.
const RevealModal = ({ modelSlug, itemId, field, method, onReveal, closeFn }) => {
  const [answer, setAnswer] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState("");
  const [codeSent, setCodeSent] = React.useState(false);
  const label = modelsUtils.getFieldLabel(modelSlug, field);
  const user = cacheHelper.get("user") || {};

  const fail = (e) => {
    setLoading(false);
    setError(utils.getErrorMessage(e));
  };

  const sendCode = () => {
    setLoading(true);
    setError("");
    api
      .post("/auth/code", { email: user.email })
      .then(() => {
        setLoading(false);
        setCodeSent(true);
      })
      .catch(fail);
  };

  const submit = (event) => {
    event.preventDefault();
    if (method === "code" && !codeSent) {
      sendCode();
      return;
    }
    setLoading(true);
    setError("");
    api
      .post(`/models/${modelSlug}/${encodeURIComponent(itemId)}/reveal`, { field, [method]: answer })
      .then((data) => {
        onReveal(data.value);
        closeFn();
      })
      .catch(fail);
  };

  const waitingForCode = method === "code" && !codeSent;

  return (
    <Modal
      title={`Reveal ${label}`}
      description="The value is shown to you only, and this is written in the audit trail."
      onClose={closeFn}
      onSubmit={submit}
      footer={
        <>
          <Spacer />
          <Button onClick={closeFn}>Cancel</Button>
          <Button type="submit" variant="primary" disabled={loading || (!waitingForCode && !answer)}>
            {loading && <Loader2 className="animate-spin" aria-hidden="true" />}
            {waitingForCode ? "Email me a code" : "Reveal"}
          </Button>
        </>
      }
    >
      <ModalError>{error}</ModalError>
      {waitingForCode ? (
        <p className="m-0 text-sm text-secondary">
          To confirm it is you, we send a code to <span className="font-medium text-foreground">{user.email}</span>.
        </p>
      ) : (
        <FormRow
          label={method === "code" ? "Code received by email" : "Your password"}
          htmlFor="reveal-confirmation"
        >
          <Input
            id="reveal-confirmation"
            type={method === "code" ? "text" : "password"}
            inputMode={method === "code" ? "numeric" : undefined}
            autoComplete={method === "code" ? "one-time-code" : "current-password"}
            autoFocus
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
          />
        </FormRow>
      )}
    </Modal>
  );
};

export default RevealModal;
