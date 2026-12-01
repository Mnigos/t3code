import { T, useGT, useMessages } from "gt-react";
import { CheckIcon, LayersIcon, PencilIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { useId, type MouseEvent, type ReactNode } from "react";

import { randomUUID } from "../../lib/utils";
import { useUiStateStore } from "../../uiStateStore";
import { ProjectRowActions } from "../ProjectComboboxRow";
import {
  deleteProjectScopeGroup,
  PROJECT_SCOPE_GROUP_NAME_MAX_LENGTH,
  projectScopeGroupNameError,
  renameProjectScopeGroup,
  saveProjectScopeGroup,
} from "../Sidebar.logic";
import { Button } from "../ui/button";
import { ComboboxItem } from "../ui/combobox";
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPanel,
  DialogPopup,
  DialogTitle,
} from "../ui/dialog";
import { Input } from "../ui/input";
import { Label } from "../ui/label";

interface ScopeItem {
  readonly value: string;
  readonly label: string;
}

/** A new group carries the projects it saves; a rename carries the group's id. */
export type ProjectScopeGroupEditor =
  | { readonly id: string; readonly name: string }
  | { readonly projectKeys: readonly string[]; readonly name: string };

export function ProjectScopeRowIcon(props: { isSelected: boolean; children: ReactNode }) {
  return (
    <span className="relative flex shrink-0">
      {props.children}
      {props.isSelected ? (
        <span className="pointer-events-none absolute -right-1 -bottom-1 grid size-3 place-items-center rounded-full bg-primary ring-2 ring-popover">
          <CheckIcon className="size-2 text-primary-foreground" strokeWidth={4} aria-hidden />
        </span>
      ) : null}
    </span>
  );
}

function RowActionButton(props: { title: string; onClick: () => void; children: ReactNode }) {
  return (
    <Button
      size="icon-xs"
      variant="ghost-muted"
      tabIndex={-1}
      aria-hidden="true"
      title={props.title}
      onPointerDown={(event) => event.stopPropagation()}
      onClick={(event: MouseEvent) => {
        event.preventDefault();
        event.stopPropagation();
        props.onClick();
      }}
    >
      {props.children}
    </Button>
  );
}

export function ProjectScopeGroupItem(props: {
  item: ScopeItem;
  projectCount: number;
  isActive: boolean;
  onRename: () => void;
  onDelete: () => void;
}) {
  const gt = useGT();
  return (
    <ComboboxItem
      hideIndicator
      value={props.item}
      aria-selected={props.isActive}
      data-selected={undefined}
      onContextMenu={(event) => {
        event.preventDefault();
        props.onRename();
      }}
    >
      <ProjectScopeRowIcon isSelected={props.isActive}>
        <LayersIcon className="size-4 shrink-0" />
      </ProjectScopeRowIcon>
      <span className="min-w-0 truncate text-sm">{props.item.label}</span>
      <span className="ml-auto shrink-0 text-xs text-muted-foreground">
        {gt("{count, plural, one {{count} project} other {{count} projects}}", {
          count: props.projectCount,
        })}
      </span>
      <ProjectRowActions
        settings={
          <>
            <RowActionButton
              title={gt("Rename group {group}", { group: props.item.label })}
              onClick={props.onRename}
            >
              <PencilIcon className="size-3.5" />
            </RowActionButton>
            <RowActionButton
              title={gt("Delete group {group}", { group: props.item.label })}
              onClick={props.onDelete}
            >
              <Trash2Icon className="size-3.5" />
            </RowActionButton>
          </>
        }
      />
    </ComboboxItem>
  );
}

export function SaveProjectScopeGroupItem(props: { item: ScopeItem }) {
  return (
    <ComboboxItem hideIndicator value={props.item}>
      <PlusIcon className="size-4 shrink-0" />
      <span className="min-w-0 truncate text-sm">{props.item.label}</span>
      {/* Keeps the row as tall as the project rows. */}
      <span className="ml-auto size-7 shrink-0 sm:size-6" />
    </ComboboxItem>
  );
}

/** Names a new group or renames one. Enter saves, Escape cancels. */
export function ProjectScopeGroupDialog(props: {
  editor: ProjectScopeGroupEditor | null;
  onEditorChange: (editor: ProjectScopeGroupEditor | null) => void;
}) {
  const gt = useGT();
  const messages = useMessages();
  const groups = useUiStateStore((store) => store.sidebarProjectScopeGroups);
  const setGroups = useUiStateStore((store) => store.setSidebarProjectScopeGroups);
  const inputId = useId();
  const errorId = useId();
  const { editor, onEditorChange } = props;
  const editingId = editor && "id" in editor ? editor.id : undefined;
  const nameError = editor
    ? projectScopeGroupNameError(editor.name, groups, editingId, messages)
    : null;

  function save() {
    if (!editor || nameError) return;
    setGroups(
      "id" in editor
        ? renameProjectScopeGroup(groups, editor.id, editor.name)
        : saveProjectScopeGroup(groups, {
            id: randomUUID(),
            name: editor.name,
            projectKeys: editor.projectKeys,
          }),
    );
    onEditorChange(null);
  }

  return (
    <Dialog
      open={editor !== null}
      onOpenChange={(open) => {
        if (!open) onEditorChange(null);
      }}
    >
      <DialogPopup>
        <form
          className="flex min-h-0 flex-col"
          onSubmit={(event) => {
            event.preventDefault();
            save();
          }}
        >
          <DialogHeader>
            <DialogTitle>
              {editingId ? <T>Rename project group</T> : <T>Save project group</T>}
            </DialogTitle>
            <DialogDescription>
              <T>
                A group filters the sidebar to its projects with one click. It is saved on this
                device.
              </T>
            </DialogDescription>
          </DialogHeader>
          <DialogPanel>
            <div className="flex flex-col gap-2">
              <Label htmlFor={inputId}>
                <T>Group name</T>
              </Label>
              <Input
                id={inputId}
                autoFocus
                value={editor?.name ?? ""}
                maxLength={PROJECT_SCOPE_GROUP_NAME_MAX_LENGTH}
                placeholder={gt("Work", { $context: "example project group name" })}
                aria-invalid={Boolean(editor?.name && nameError)}
                aria-describedby={nameError && editor?.name ? errorId : undefined}
                onChange={(event) =>
                  editor && onEditorChange({ ...editor, name: event.target.value })
                }
              />
              {nameError && editor?.name ? (
                <p id={errorId} className="text-sm text-destructive-foreground">
                  {nameError}
                </p>
              ) : null}
            </div>
          </DialogPanel>
          <DialogFooter>
            {editingId ? (
              <Button
                variant="destructive-outline"
                className="mr-auto"
                onClick={() => {
                  setGroups(deleteProjectScopeGroup(groups, editingId));
                  onEditorChange(null);
                }}
              >
                <T>Delete group</T>
              </Button>
            ) : null}
            <Button variant="outline" onClick={() => onEditorChange(null)}>
              <T>Cancel</T>
            </Button>
            <Button type="submit" disabled={nameError !== null}>
              <T>Save</T>
            </Button>
          </DialogFooter>
        </form>
      </DialogPopup>
    </Dialog>
  );
}
