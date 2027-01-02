import React, { useState } from "react";
import { Plus, CheckCircle, Circle, Trash2, GripVertical, Edit2, X, Check, Link2 } from "lucide-react";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useGoalStore } from "../stores/useGoalStore";
import { useRoutineStore } from "../stores/useRoutineStore";

const RoutineItem = ({ routine, isCompleted, toggleRoutineStatus, deleteRoutine, dateString, updateRoutine, onJumpToGoal }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(routine.title);
  
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: routine.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 50 : 1,
    opacity: isDragging ? 0.5 : 1,
  };

  const handleSave = () => {
    if(editTitle.trim() && editTitle !== routine.title) {
      updateRoutine(routine.id, editTitle);
    }
    setIsEditing(false);
  }

  const handleDelete = () => {
    if(window.confirm("Apakah Anda yakin ingin menghapus rutinitas ini?")) {
      deleteRoutine(routine.id);
    }
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      // Klik di mana saja pada baris mencentang; tombol bulat ikut lewat bubbling
      onClick={() => !isEditing && toggleRoutineStatus(routine.id, dateString)}
      className={`group cursor-pointer flex items-center justify-between p-4 rounded-2xl border transition-all ${
        isCompleted
          ? "bg-lime-500/5 border-lime-500/20"
          : "bg-white/5 border-white/10 hover:bg-white/10"
      }`}
    >
      <div className="flex items-center gap-3 flex-1 min-w-0">
        <div 
          {...attributes} 
          {...listeners} 
          onClick={(e) => e.stopPropagation()}
          className="cursor-grab active:cursor-grabbing text-gray-500 hover:text-lime-300 opacity-40 lg:opacity-0 lg:group-hover:opacity-40 transition-opacity p-1 touch-none"
        >
          <GripVertical size={16} />
        </div>
        
        <button
          type="button"
          aria-pressed={isCompleted}
          aria-label={routine.title}
          className={`transition-colors flex-shrink-0 ${
            isCompleted ? "text-lime-400" : "text-gray-500 group-hover:text-lime-400"
          }`}
        >
          {isCompleted ? <CheckCircle size={24} /> : <Circle size={24} />}
        </button>
        
        {isEditing ? (
           <div className="flex items-center gap-2 flex-1">
             <input 
               autoFocus
               value={editTitle}
               maxLength={200}
               onChange={(e) => setEditTitle(e.target.value)}
               onKeyDown={(e) => { if(e.key === 'Enter') handleSave(); if(e.key === 'Escape') setIsEditing(false); }}
               className="flex-1 bg-black/50 border border-lime-500/30 rounded-lg px-3 py-1 text-sm text-white focus:outline-none focus:border-lime-400"
             />
             <button onClick={handleSave} className="text-lime-400 hover:text-lime-300"><Check size={16}/></button>
             <button onClick={() => { setIsEditing(false); setEditTitle(routine.title); }} className="text-gray-400 hover:text-white"><X size={16}/></button>
           </div>
        ) : (
          <div className="flex flex-col min-w-0">
            <span
              className={`font-bold text-sm break-words ${
                isCompleted ? "text-gray-400 line-through" : "text-white"
              }`}
            >
              {routine.title}
            </span>
            {routine.linkedGoalTitle && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onJumpToGoal?.(routine);
                }}
                className="inline-flex items-center gap-1 w-max max-w-full text-[10px] font-bold text-lime-300/80 hover:text-lime-300 transition-colors mt-0.5 truncate"
                title={routine.linkedGoalTitle}
              >
                <Link2 size={10} className="shrink-0" />
                <span className="truncate">{routine.linkedGoalTitle}</span>
              </button>
            )}
          </div>
        )}
      </div>

      {!isEditing && (
        // Layar sentuh tidak punya hover, jadi tombolnya selalu terlihat di sana
        <div
          onClick={(e) => e.stopPropagation()}
          className="flex items-center gap-1 [@media(hover:hover)]:opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-all ml-2"
        >
          <button
            onClick={() => setIsEditing(true)}
            className="p-2 text-gray-600 hover:text-lime-400 hover:bg-lime-400/10 rounded-xl"
            title="Edit Rutinitas"
          >
            <Edit2 size={16} />
          </button>
          <button
            onClick={handleDelete}
            className="p-2 text-gray-600 hover:text-red-400 hover:bg-red-400/10 rounded-xl"
            title="Hapus Rutinitas"
          >
            <Trash2 size={16} />
          </button>
        </div>
      )}
    </div>
  );
}

/**
 * Daftar rutinitas yang bisa dicentang, diurutkan, diedit, dan ditambah.
 * @param {object} props
 * @param {Array<object>} props.items Rutinitas yang ditampilkan (harian atau mingguan)
 * @param {string} props.dateKey Tanggal yang dicatat saat dicentang
 * @param {object} [props.metadata] Field tambahan untuk rutinitas baru
 * @param {string} props.placeholder
 * @param {string} props.emptyText
 */
export const RoutineList = ({ items, dateKey, metadata, placeholder, emptyText }) => {
  const { routines, routineLogs, addRoutine, deleteRoutine, toggleRoutineStatus, updateRoutine, setRoutines } = useRoutineStore();
  const setSelectedTimeframe = useGoalStore((state) => state.setSelectedTimeframe);
  const setSelectedYear = useGoalStore((state) => state.setSelectedYear);
  const setCurrentView = useGoalStore((state) => state.setCurrentView);
  const goals = useGoalStore((state) => state.goals);

  const handleJumpToGoal = (routine) => {
    const linkedGoal = goals.find((g) => g.id === routine.linkedGoalId);
    if (linkedGoal?.targetYear) setSelectedYear(linkedGoal.targetYear);
    setSelectedTimeframe("Yearly");
    setCurrentView("planner");
  };
  const [newRoutine, setNewRoutine] = useState("");

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, {
      activationConstraint: {
        delay: 200,
        tolerance: 6,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEnd = ({ active, over }) => {
    if (!over || active.id === over.id) return;
    const from = items.findIndex((r) => r.id === active.id);
    const to = items.findIndex((r) => r.id === over.id);
    // Hanya urutan daftar ini yang berubah; rutinitas jenis lain tetap di tempatnya
    const moved = arrayMove(items, from, to);
    const ids = new Set(items.map((r) => r.id));
    setRoutines(routines.map((r) => (ids.has(r.id) ? moved.shift() : r)));
  };

  const handleAdd = (e) => {
    e.preventDefault();
    if (newRoutine.trim()) {
      addRoutine(newRoutine, metadata);
      setNewRoutine("");
    }
  };

  return (
    <>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        <div className="flex flex-col gap-3">
          <SortableContext items={items.map((r) => r.id)} strategy={verticalListSortingStrategy}>
            {items.map((routine) => (
              <RoutineItem
                key={routine.id}
                routine={routine}
                isCompleted={routineLogs.some(
                  (log) => log.routineId === routine.id && log.date === dateKey
                )}
                toggleRoutineStatus={toggleRoutineStatus}
                deleteRoutine={deleteRoutine}
                dateString={dateKey}
                updateRoutine={updateRoutine}
                onJumpToGoal={handleJumpToGoal}
              />
            ))}
          </SortableContext>

          {items.length === 0 && (
            <div className="text-center py-10 text-gray-500 font-medium text-sm border border-dashed border-white/10 rounded-2xl">
              {emptyText}
            </div>
          )}
        </div>
      </DndContext>

      {/* Add New Routine */}
      <form onSubmit={handleAdd} className="mt-6 flex items-center gap-3">
        <input
          type="text"
          value={newRoutine}
          maxLength={200}
          onChange={(e) => setNewRoutine(e.target.value)}
          placeholder={placeholder}
          aria-label={placeholder}
          className="flex-1 min-w-0 bg-white/5 border border-white/10 rounded-2xl px-5 py-4 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-lime-500/50 transition-all focus:bg-white/10"
        />
        <button
          type="submit"
          disabled={!newRoutine.trim()}
          aria-label={placeholder}
          className="bg-lime-400 text-black p-4 rounded-2xl hover:bg-lime-300 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Plus size={20} />
        </button>
      </form>
    </>
  );
};
