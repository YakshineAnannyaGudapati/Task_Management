import { useEffect, useState, useRef } from "react";
import { useAuth } from '../../hooks/useAuth';
import {
  DndContext,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  pointerWithin,
} from "@dnd-kit/core";
import type { DragEndEvent } from "@dnd-kit/core";
import { useDroppable } from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Check, Zap, Bookmark } from "lucide-react";

import { kanbanColumns } from "../../constants/kanbanData";
import TopNavBar from "../layout/TopNavBar";
import ProjectPathBreadcrumb from "./ProjectPathBreadcrumb";
import api from "../../api";
import { toast } from '../../lib/toast';

// Helpers to normalize assignee/user info so the UI can show avatar or initials
function getAssigneeName(a: any) {
  if (!a) return "";
  // prefer a single 'name' field
  if (a.name) return String(a.name).trim();
  // try snake_case/camelCase first/last
  const first = a.first_name ?? a.firstName ?? "";
  const last = a.last_name ?? a.lastName ?? "";
  if (first || last) return `${String(first).trim()} ${String(last).trim()}`.trim();
  // try email local-part
  if (a.email) {
    const local = String(a.email).split('@')[0];
    return local.replace(/[._]/g, ' ');
  }
  return "";
}

function getAssigneeAvatar(a: any) {
  if (!a) return null;
  // various possible fields
  const raw = a.avatar ?? a.profile_image ?? a.profileImage ?? a.image ?? a.picture ?? null;
  if (!raw) return null;
  const s = String(raw);
  // if already absolute URL
  if (/^https?:\/\//.test(s)) {
    // absolute URL already
    return s;
  }
  // if it's an images path already
  const base = api?.defaults?.baseURL ?? '';
  // strip possible '/public' prefix that some records include
  const cleaned = s.replace(/^\/public\//, '').replace(/^public\//, '');
  if (cleaned.startsWith('/images/') || cleaned.startsWith('images/')) {
    const resolved = `${base.replace(/\/$/, '')}${cleaned.startsWith('/') ? '' : '/'}${cleaned}`;
    return resolved;
  }
  // otherwise assume it's a filename stored in profiles folder
  const resolved = `${base.replace(/\/$/, '')}/images/profiles/${cleaned}`;
  return resolved;
}

function normalizeUser(u: any) {
  if (!u) return u;
  const src = u.user ? u.user : u;
  const id =
    src._id ||
    src.id ||
    src.user_id ||
    src.userId ||
    (src.email ? src.email.toLowerCase() : undefined);

  return {
    ...src,
    _id: String(id || Math.random()), // force consistent id
    avatar: getAssigneeAvatar(src),
    name: getAssigneeName(src),
    email: src.email?.toLowerCase() || "",
  };
}



interface SortableTaskProps {
  task: any;
  tasks?: any[];
  users?: any[];
  onClick?: (task: any) => void;
  onDrawer?: () => void;
  onTasksChange?: (tasks: any[]) => void;
  dragHappened: React.MutableRefObject<boolean>;
  disableMenu?: boolean;
  onTaskComplete?: (id: string) => Promise<void>;
  readOnly?: boolean;
}

function SortableTask({ task, tasks, users, onClick, onDrawer, onTasksChange, dragHappened, disableMenu, onTaskComplete, readOnly = false }: SortableTaskProps) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ 
    id: task.id,
    disabled: readOnly // Disable sorting in read-only mode
  });
  
  const { user } = useAuth();
  const isEmployee = !!user?.roles?.includes('employee');
  const canModify = !readOnly && (!isEmployee || (task.assigneeId && String(user?.id) === String(task.assigneeId)));
  const [showMenu, setShowMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const [showEditTask, setShowEditTask] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setShowMenu(false);
      }
    }
    if (showMenu) document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showMenu]);

  async function handleDeleteTask() {
    try {
      await api.delete(`/tasks/${task.id}`);
      if (onTasksChange && tasks) onTasksChange(tasks.filter((t) => t.id !== task.id));
      toast('Task deleted.');
    } catch (e) {
      console.error('Failed to delete task', e);
      toast('Failed to delete task.');
    } finally {
      setShowDeleteConfirm(false);
    }
  }

  function handleConfirmDelete() {
    setShowDeleteConfirm(true);
    setShowMenu(false);
  }


  const style = { transform: CSS.Transform.toString(transform), transition, touchAction: readOnly ? 'auto' : 'none' };

  return (
    <div
      ref={setNodeRef}
      {...attributes}
      {...(readOnly ? {} : listeners)}
      style={style}
className={`bg-white border border-gray-200 rounded-lg p-3 md:p-4 shadow-sm flex items-start hover:shadow-md transition-shadow relative ${readOnly ? 'cursor-default' : 'cursor-move'}`}
      onClick={(e) => {
        e.stopPropagation();
        if (!dragHappened.current) onClick?.(task);
      }}
    >
      <div className="flex flex-col flex-1" onClick={onDrawer}>
        <span className="font-normal text-gray-800 leading-snug mb-2">{task.title}</span>
        <div className="flex items-center justify-between mt-auto">
          <div className="flex items-center gap-2">
            {renderStatusIcon(task.status, task.attention)}
            <span className="text-xs text-gray-600">{task.id}</span>
          </div>

          {/* avatar */}
          {(() => {
            const avatarSrc = getAssigneeAvatar(task.assignee);
            const nameForInitials = getAssigneeName(task.assignee) || task.assignee?.name || task.assignee?.id || '';
            if (avatarSrc) return <img src={avatarSrc} alt={nameForInitials} className="w-7 h-7 rounded-full border border-gray-200" />;
            return (
              <div className="w-7 h-7 rounded-full bg-gray-200 border border-gray-300 flex items-center justify-center text-[10px] text-gray-700">
                {getInitials(nameForInitials)}
              </div>
            );
          })()}

          {/* Task menu (hidden for employees) */}
          {!isEmployee && !disableMenu ? (
            <div className="relative group ml-2" ref={menuRef}>
              {canModify && !disableMenu && (
                <button
                  className="p-1 rounded-full hover:bg-gray-100"
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowMenu((v) => !v);
                  }}
                >
                  <span className="sr-only">Open menu</span>
                  <svg width="20" height="20" fill="none" viewBox="0 0 24 24">
                    <circle cx="5" cy="12" r="2" fill="currentColor" />
                    <circle cx="12" cy="12" r="2" fill="currentColor" />
                    <circle cx="19" cy="12" r="2" fill="currentColor" />
                  </svg>
                </button>
              )}

              {showMenu && task.status !== 'done' && task.status !== 'completed' && (
                <div className="absolute right-0 mt-2 w-40 bg-white rounded-md shadow-lg py-1 border border-gray-200 z-50">
                  <button
                    className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowEditTask(true);
                      setShowMenu(false);
                    }}
                  >
                    Edit
                  </button>
                  {canModify && (
                    <>
                      <button
                        className="block w-full text-left px-4 py-2 text-sm text-green-700 hover:bg-green-100"
                        onClick={(e) => {
                          e.stopPropagation();
                          setShowMenu(false);
                          setShowConfirm(true);
                        }}
                      >
                        Complete
                      </button>
                      <button
                        className="block w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-100"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleConfirmDelete();
                        }}
                      >
                        Delete
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          ) : null}
        </div>
      </div>

      {/* Delete confirm */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-sm p-4">
            <div className="font-semibold mb-2">Delete Task</div>
            <div className="mb-4">Are you sure you want to delete this task? This action cannot be undone.</div>
            <div className="flex justify-end gap-2">
              <button 
                className="px-3 py-1 bg-gray-100 rounded" 
                onClick={(e) => {
                  e.stopPropagation();
                  setShowDeleteConfirm(false);
                }}
              >
                Cancel
              </button>
              <button 
                className="px-3 py-1 bg-red-600 text-white rounded"
                onClick={async (e) => {
                  e.stopPropagation();
                  await handleDeleteTask();
                }}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Complete confirm */}
      {showConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-sm p-4">
            <div className="font-semibold mb-2">Complete Task</div>
            <div className="mb-4">Are you sure you want to mark this task as completed?</div>
            <div className="flex justify-end gap-2">
              <button 
                className="px-3 py-1 bg-gray-100 rounded" 
                onClick={(e) => {
                  e.stopPropagation();
                  setShowConfirm(false);
                }}
              >
                Cancel
              </button>
              <button 
                className="px-3 py-1 bg-green-600 text-white rounded"
                onClick={async (e) => {
                  e.stopPropagation();
                  try {
                    if (onTaskComplete) {
                      await onTaskComplete(task.id);
                      if (onTasksChange && tasks) {
                        const updated = tasks.map((t) => 
                          t.id === task.id 
                            ? { ...t, status: 'done', completedAt: new Date().toISOString() } 
                            : t
                        );
                        onTasksChange(updated);
                      }
                      toast('Task marked as completed.');
                    } else {
                      await api.put(`/tasks/${task.id}`, { 
                        status: 'done', 
                        completed_at: new Date().toISOString() 
                      });
                    if (onTasksChange && tasks) {
                      const updated = tasks.map((t) => t.id === task.id ? { ...t, status: 'done', completedAt: new Date().toISOString() } : t);
                      onTasksChange(updated);
                    }
                    toast('Task marked as completed.');
                  }
                } catch (err) {
                  console.error('Failed to mark task complete', err);
                  toast('Failed to complete task.');
                } finally {
                  setShowConfirm(false);
                }
              }}>Confirm</button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Task Modal */}
      {showEditTask && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md">
            <div className="p-4 border-b font-semibold">Edit Task</div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const f = e.target as any;
                const assigneeUser = users?.find((u) => u._id === f.assignee?.value);
                const updatedTask = {
                  ...task,
                  title: f.title.value,
                  description: f.description.value,
                  assigneeId: f.assignee?.value || null,
                  assignee: assigneeUser
                    ? { id: f.assignee.value, name: [assigneeUser.first_name || assigneeUser.firstName, assigneeUser.last_name || assigneeUser.lastName].filter(Boolean).join(' ') }
                    : task.assignee,
                  status: f.status.value,
                  priority: f.priority.value,
                  dueDate: f.dueDate.value || null,
                };
                try {
                  await api.put(`/tasks/${task.id}`, {
                    name: f.title.value,
                    description: f.description.value,
                    assignee_id: f.assignee?.value || null,
                    status: f.status.value,
                    priority: f.priority.value,
                    due_date: f.dueDate.value || null,
                  });
                  if (onTasksChange && tasks) onTasksChange(tasks.map((t) => (t.id === task.id ? updatedTask : t)));
                  toast('Task updated successfully.');
                  setShowEditTask(false);
                } catch (err) {
                  console.error('Failed to update task', err);
                  toast('Failed to update task.');
                }
              }}
              className="p-4 space-y-3"
            >
              <div>
                <label className="block text-sm text-gray-700 mb-1">Title</label>
                <input name="title" defaultValue={task.title} className="w-full border rounded px-3 py-2" required />
              </div>
              <div>
                <label className="block text-sm text-gray-700 mb-1">Description</label>
                <textarea name="description" defaultValue={task.description} className="w-full border rounded px-3 py-2" rows={3} />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm text-gray-700 mb-1">Assignee</label>
                  <select name="assignee" defaultValue={task.assignee?.id || ''} className="w-full border rounded px-3 py-2">
                    <option value="">Unassigned</option>
                    {users?.map((u) => (
                      <option key={u._id} value={u._id}>{u.first_name || u.firstName} {u.last_name || u.lastName}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm text-gray-700 mb-1">Status</label>
                  <select name="status" defaultValue={task.status} className="w-full border rounded px-3 py-2">
                    {kanbanColumns.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm text-gray-700 mb-1">Priority</label>
                  <select name="priority" defaultValue={task.priority || 'medium'} className="w-full border rounded px-3 py-2">
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm text-gray-700 mb-1">Due Date</label>
                  <input type="date" name="dueDate" defaultValue={task.dueDate ? task.dueDate.slice(0, 10) : ''} className="w-full border rounded px-3 py-2" />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={(e) => { e.stopPropagation(); setShowEditTask(false); }} className="px-3 py-1 bg-gray-100 rounded">Cancel</button>
                <button type="submit" onClick={(e) => e.stopPropagation()} className="px-3 py-1 bg-blue-600 text-white rounded">Save</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function DroppableColumn({ id, children }: { id: string; children: React.ReactNode }) {
  const { setNodeRef } = useDroppable({ id });
  return (
    <div ref={setNodeRef} className="flex-1 bg-white rounded-xl shadow p-3 md:p-4 min-h-[400px]">
      {children}
    </div>
  );
}

interface KanbanBoardProps {
  showHeader?: boolean;
  searchQuery?: string;
  tasks?: any[];
  users?: any[];
  onTaskClick?: (task: any) => void;
  onTasksChange?: (tasks: any[]) => void;
  onOpenDrawer?: () => void;
  disableTaskMenus?: boolean;
  readOnly?: boolean; // New prop to disable drag and drop
}

export default function KanbanBoard({ 
  showHeader = true, 
  searchQuery = "", 
  tasks: tasksProp = [], 
  users: usersProp = [], 
  onTaskClick, 
  onTasksChange,
  onOpenDrawer, 
  disableTaskMenus = false,
  readOnly = false // Default to false for backward compatibility
}: KanbanBoardProps) {
  const [users, setUsers] = useState<any[]>(usersProp);
  const dragHappened = useRef(false);

  useEffect(() => {
    // If parent passed a usersProp (e.g., SprintScreen) prefer it and avoid overwriting
    if (Array.isArray(usersProp) && usersProp.length > 0) {
      setUsers(usersProp.map((u: any) => normalizeUser(u)));
      return;
    }

    let mounted = true;
    async function fetchUsers() {
      try {
        const teamRes = await api.get(`/projects/${tasksProp[0]?.projectId}/team`);
        console.log('[DEBUG] team API raw response:', teamRes);
        const teamData = teamRes?.data?.data;
        if (mounted) {
            if (Array.isArray(teamData) && teamData.length > 0) {
            // Normalize users first
const normalized = (teamData || [])
  .map((x: any) => normalizeUser(x))
  .filter((u: any) => u && (u._id || u.email));

// ✅ Deduplicate by both id and email
const seen = new Map<string, any>();
for (const u of normalized) {
  const key =
    String(u._id || '').trim().toLowerCase() ||
    String(u.email || '').trim().toLowerCase();
  if (!key) continue;
  if (!seen.has(key)) seen.set(key, u);
}
const deduped = Array.from(seen.values());

// ✅ Sort alphabetically for consistency (optional)
deduped.sort((a, b) => a.name?.localeCompare(b.name || '') || 0);

console.log('[DEBUG] normalized + deduped team members:', deduped);
setUsers(deduped);

          } else {
            const ids = Array.from(new Set((tasksProp || []).map((t: any) => t.assigneeId || t.assignee?.id).filter(Boolean)));
            console.log('[DEBUG] fallback assignee ids:', ids);
            const fetched: any[] = [];
            for (const id of ids) {
              try {
                const uRes = await api.get(`/users/${id}`);
                console.log('[DEBUG] fetched user for id', id, uRes?.data?.data || uRes?.data);
                fetched.push(normalizeUser(uRes?.data?.data || uRes?.data));
              } catch (e) {
                console.warn('Failed to fetch user', id, e);
              }
            }
            setUsers(fetched);
          }
        }
      } catch (err) {
        console.error("Error fetching users:", err);
      }
    }
    if (tasksProp.length) fetchUsers();
    return () => {
      mounted = false;
    };
  }, [tasksProp, usersProp]);

  // Disable sensors in read-only mode
  const sensors = useSensors(
    useSensor(PointerSensor, { 
      activationConstraint: { distance: 5 },
      enabled: !readOnly // Disable pointer sensor in read-only mode
    }), 
    useSensor(TouchSensor, { 
      activationConstraint: { delay: 150, tolerance: 5 },
      enabled: !readOnly // Disable touch sensor in read-only mode
    })
  );

  const handleDragStart = () => {
    if (readOnly) return; // Don't allow drag if in read-only mode
    dragHappened.current = true;
  };

  const handleTaskClick = (task: any) => {
    if (dragHappened.current) {
      return;
    }
    onTaskClick?.(task);
  };

  const handleDrawer = () =>{
    console.log("entered")
    onOpenDrawer()
  }

  const handleDragEnd = async (event: DragEndEvent) => {
    if (readOnly) return; // Don't process drag end in read-only mode
    
    const { active, over } = event;
    if (!over) return;

    setTimeout(() => {
      dragHappened.current = false;
    }, 100);

    const prev = tasksProp;
    const activeIndex = prev.findIndex((t: any) => t.id === active.id);
    if (activeIndex === -1) return;

    if ((prev[activeIndex].status === 'done' || prev[activeIndex].status === 'completed') && String(over.id) !== 'done') {
      return;
    }
    const columnIds = new Set(kanbanColumns.map((c) => c.id));
    if (columnIds.has(String(over.id))) {
      const targetStatus = String(over.id);
      const updated = [...prev];
      updated[activeIndex] = { ...updated[activeIndex], status: targetStatus };
      
      // Persist status change to database
      try {
        await api.put(`/tasks/${updated[activeIndex].id}`, { status: targetStatus });
        onTasksChange?.(updated);
      } catch (e) {
        console.error('Failed to update task status', e);
        toast('Failed to update task status.');
      }
      return;
    }
    if (active.id !== over.id) {
      const overIndex = prev.findIndex((t: any) => t.id === over.id);
      if (overIndex === -1) return;
      if (prev[activeIndex].status === prev[overIndex].status) {
        const updatedOrder = arrayMove(prev, activeIndex, overIndex);
        onTasksChange?.(updatedOrder);
      } else {
        const updated = [...prev];
        updated[activeIndex] = { ...updated[activeIndex], status: prev[overIndex].status };
        
        // Persist status change to database
        try {
          await api.put(`/tasks/${updated[activeIndex].id}`, { status: prev[overIndex].status });
          const reOrdered = arrayMove(updated, activeIndex, overIndex);
          onTasksChange?.(reOrdered);
        } catch (e) {
          console.error('Failed to update task status', e);
          toast('Failed to update task status.');
        }
      }
    }
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const visibleTasks = normalizedQuery
    ? tasksProp.filter((task: any) => {
        const inTitle = task.title?.toLowerCase().includes(normalizedQuery);
        const inId = String(task.id).toLowerCase().includes(normalizedQuery);
        const inAssignee = task.assignee?.name?.toLowerCase().includes(normalizedQuery);
        return inTitle || inId || inAssignee;
      })
    : tasksProp;

  const getTasksByColumn = (colId: string) => visibleTasks.filter((task: any) => task.status === colId);

  return (
    <div className="min-h-screen bg-gray-50">
      {showHeader && (
        <>
          <TopNavBar />
          <ProjectPathBreadcrumb />
          {/* Members beside search bar */}
          <div className="flex items-center justify-end px-4 sm:px-6 md:px-8 lg:px-10 mt-2 mb-2">
            <div className="flex items-center gap-2">
              {users && users.length > 0 ? (
                users.map((u) => (
                  <div key={u._id} className="flex flex-col items-center mx-1">
                    {u.avatar ? (
                      <img src={u.avatar} alt={u.name} className="w-8 h-8 rounded-full border border-gray-300" />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-gray-200 border border-gray-300 flex items-center justify-center text-xs text-gray-700">
                        {getInitials(u.name)}
                      </div>
                    )}
                    <span className="text-[10px] text-gray-600 mt-1 max-w-[60px] truncate">{u.name}</span>
                  </div>
                ))
              ) : (
                <span className="text-xs text-gray-400">No members</span>
              )}
            </div>
          </div>
        </>
      )}

      <DndContext sensors={sensors} collisionDetection={pointerWithin} onDragStart={handleDragStart} onDragEnd={handleDragEnd} autoScroll>
        <div className="grid gap-4 sm:gap-6 px-4 sm:px-6 md:px-8 lg:px-10 py-4 sm:py-6 md:py-8 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 overflow-x-auto">
          {kanbanColumns.map((col) => {
            const colTasks = getTasksByColumn(col.id);
            return (
              <DroppableColumn key={col.id} id={col.id}>
                <div className="flex items-center justify-between mb-3 md:mb-4 px-1">
                  <h2 className="text-sm md:text-base font-normal text-gray-700 tracking-wide">
                    {col.title} <span className="text-gray-500">{colTasks.length}/{visibleTasks.length}</span>
                  </h2>
                </div>
                <SortableContext items={colTasks.map((t: any) => t.id)} strategy={verticalListSortingStrategy}>
                  <div className="space-y-3">
                    {colTasks.map((task: any) => (
                      <SortableTask
                        key={task.id}
                        task={task}
                        tasks={tasksProp}
                        users={users}
                        onClick={onTaskClick}
                        onDrawer={onOpenDrawer}
                        onTasksChange={onTasksChange}
                        disableMenu={disableTaskMenus}
                        dragHappened={dragHappened}
                        readOnly={readOnly}
                      />
                    ))}
                  </div>
                </SortableContext>
              </DroppableColumn>
            );
          })}
        </div>
      </DndContext>
    </div>
  );
}

function renderStatusIcon(status: string, attention?: boolean) {
  const base = "inline-flex items-center justify-center w-4 h-4 rounded-sm";
  if (attention) {
    return (
      <span className={`${base} bg-red-500 relative`} aria-label="Attention">
        <span className="absolute w-2 h-2 bg-white rounded-full" />
      </span>
    );
  }
  switch (status) {
    case "done":
      return (
        <span className={`${base} bg-blue-400`} aria-label="Done">
          <Check className="w-3 h-3 text-white" />
        </span>
      );
    case "inprogress":
    case "inreview":
    case "qa":
      return (
        <span className={`${base} bg-purple-500`} aria-label="In progress">
          <Zap className="w-3 h-3 text-white" />
        </span>
      );
    case "todo":
      return (
        <span className={`${base} bg-green-500`} aria-label="Bookmark">
          <Bookmark className="w-3 h-3 text-white" />
        </span>
      );
    default:
      return (
        <span className={`${base} bg-red-500 relative`} aria-label="Attention">
          <span className="absolute w-2 h-2 bg-white rounded-full" />
        </span>
      );
  }
}

function getInitials(name?: string) {
  if (!name) return "";
  const parts = name.trim().split(/\s+/);
  return (parts[0]?.[0] + (parts[1]?.[0] || "")).toUpperCase();
}
