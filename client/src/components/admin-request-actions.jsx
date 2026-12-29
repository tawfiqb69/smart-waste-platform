"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import ConfirmDialog from "@/components/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function AdminRequestActions({ request, onChanged }) {
  const [operators, setOperators] = useState([]);
  const [operatorId, setOperatorId] = useState("");
  const [reason, setReason] = useState("");
  const [confirming, setConfirming] = useState(null); // "reject", "cancel" or null
  const [isBusy, setIsBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    apiFetch("/api/requests/operators")
      .then((response) => setOperators(response.data))
      .catch((error) => setMessage(error.message));
  }, []);

  const canChange = ["REQUESTED", "APPROVED", "SCHEDULED"].includes(request.status);
  const isNew = request.status === "REQUESTED";
  const choices = operators.filter((operator) => operator._id !== request.operatorId?._id);

  async function send(action, body, successText) {
    setIsBusy(true);
    setMessage("");
    try {
      await apiFetch(`/api/requests/${request._id}/${action}`, {
        method: "PATCH",
        body: JSON.stringify(body),
      });
      setMessage(successText);
      setOperatorId("");
      setReason("");
    } catch (error) {
      setMessage(error.message);
    }
    setIsBusy(false);
    setConfirming(null);
    onChanged();
  }

  function handleReject() {
    if (reason.trim().length < 3) {
      setMessage("Enter a reason of at least 3 characters");
      return;
    }
    setMessage("");
    setConfirming("reject");
  }

  return (
    <section className="space-y-3">
      {message && <p role="status">{message}</p>}

      {canChange && (
        <div className="space-y-3 rounded-md border p-3">
          <div className="flex flex-wrap gap-2">
            <select
              className="min-w-0 flex-1 rounded-md border bg-background px-2 py-1.5"
              aria-label="Operator"
              value={operatorId}
              onChange={(event) => setOperatorId(event.target.value)}
            >
              <option value="">Select an operator</option>
              {choices.map((operator) => (
                <option key={operator._id} value={operator._id}>
                  {operator.name}
                </option>
              ))}
            </select>
            <Button
              disabled={!operatorId || isBusy}
              onClick={() =>
                isNew
                  ? send("approve", { operatorId }, "Request approved and assigned")
                  : send("assign", { operatorId }, "Operator changed")
              }
            >
              {isBusy ? "Saving..." : isNew ? "Approve and assign" : "Reassign"}
            </Button>
          </div>

          <div className="flex flex-wrap gap-2">
            <Input
              className="min-w-0 flex-1"
              placeholder="Rejection reason"
              aria-label="Rejection reason"
              maxLength={300}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
            />
            <Button variant="outline" disabled={isBusy} onClick={handleReject}>
              Reject
            </Button>
          </div>

          <Button variant="outline" disabled={isBusy} onClick={() => setConfirming("cancel")}>
            Cancel request
          </Button>
        </div>
      )}

      <ConfirmDialog
        open={confirming !== null}
        title={confirming === "reject" ? "Reject this request?" : "Cancel this request?"}
        description="This cannot be undone."
        isBusy={isBusy}
        onCancel={() => setConfirming(null)}
        onConfirm={() =>
          confirming === "reject"
            ? send("reject", { reason }, "Request rejected")
            : send("admin-cancel", {}, "Request cancelled")
        }
      />
    </section>
  );
}