"use client";

import { AlertTriangle } from "lucide-react";
import Button from "./Button";
import Modal from "./Modal";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
  loading?: boolean;
  /** Red/danger styling for delete or irreversible actions */
  destructive?: boolean;
}

export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = "Delete",
  onConfirm,
  onCancel,
  loading = false,
  destructive = true,
}: ConfirmDialogProps) {
  return (
    <Modal
      open={open}
      onClose={onCancel}
      title={title}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onCancel} disabled={loading}>
            Cancel
          </Button>
          <Button
            variant={destructive ? "danger" : "primary"}
            onClick={() => void onConfirm()}
            loading={loading}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="flex items-start gap-4">
        <div
          className={
            destructive
              ? "flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-50"
              : "flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-50"
          }
        >
          <AlertTriangle
            className={
              destructive ? "h-5 w-5 text-red-600" : "h-5 w-5 text-indigo-600"
            }
          />
        </div>
        <p className="text-sm text-gray-600 mt-2">{message}</p>
      </div>
    </Modal>
  );
}
