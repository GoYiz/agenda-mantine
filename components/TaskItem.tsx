import React, { useState, useRef } from 'react';
import { 
  Check, 
  Trash2, 
  Calendar as CalendarIcon, 
  Sparkles, 
  ChevronDown, 
  ChevronRight, 
  Bell, 
  BellOff 
} from 'lucide-react';
import { Task } from '../types';
import { generateSubtasks } from '../services/gemini';
import { Translation } from '../services/translations';
import { 
  Card, 
  Checkbox, 
  Group, 
  Text, 
  ActionIcon, 
  Collapse, 
  Button, 
  TextInput, 
  Badge,
  Loader,
  Box
} from '@mantine/core';

interface TaskItemProps {
  task: Task;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  onUpdate: (task: Task) => void;
  t: Translation;
}

const TaskItem: React.FC<TaskItemProps> = ({ task, onToggle, onDelete, onUpdate, t }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const dateInputRef = useRef<HTMLInputElement>(null);

  const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const date = e.target.value ? new Date(e.target.value).getTime() : undefined;
    onUpdate({ ...task, dueDate: date, reminderSet: !!date });
  };

  const triggerDatePicker = () => {
    try {
      dateInputRef.current?.showPicker();
    } catch (error) {
      console.warn("showPicker not supported or blocked:", error);
    }
  };

  const formatDate = (timestamp?: number) => {
    if (!timestamp) return '';
    const date = new Date(timestamp);
    const today = new Date();
    const isToday = date.getDate() === today.getDate() && 
                    date.getMonth() === today.getMonth() && 
                    date.getFullYear() === today.getFullYear();
    
    const timeStr = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    
    if (isToday) return `${t.todayDate} ${timeStr}`;
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' }) + ` ${timeStr}`;
  };

  const handleGenerateSubtasks = async () => {
    if (!process.env.API_KEY) {
        alert("Please set API_KEY in your environment to use AI features.");
        return;
    }
    setIsAiLoading(true);
    try {
        const newSubtasks = await generateSubtasks(task.title);
        onUpdate({
            ...task,
            subtasks: [...task.subtasks, ...newSubtasks]
        });
        setIsExpanded(true);
    } catch (err) {
        console.error(err);
        alert("Failed to generate subtasks.");
    } finally {
        setIsAiLoading(false);
    }
  };

  const toggleSubtask = (subtaskId: string) => {
    const updatedSubtasks = task.subtasks.map(st => 
        st.id === subtaskId ? { ...st, completed: !st.completed } : st
    );
    onUpdate({ ...task, subtasks: updatedSubtasks });
  };

  return (
    <Card 
      withBorder 
      padding="sm" 
      radius="md" 
      mb="xs"
      className="group"
      bg={task.completed ? 'var(--mantine-color-default-hover)' : 'var(--mantine-color-body)'}
      style={{ 
        transition: 'background-color 0.2s',
        opacity: task.completed ? 0.6 : 1,
      }}
      onMouseEnter={(e) => {
         if (!task.completed) e.currentTarget.style.backgroundColor = 'var(--mantine-color-default-hover)';
      }}
      onMouseLeave={(e) => {
         if (!task.completed) e.currentTarget.style.backgroundColor = 'var(--mantine-color-body)';
      }}
    >
      <Group align="flex-start" wrap="nowrap">
        <Checkbox 
          checked={task.completed} 
          onChange={() => onToggle(task.id)}
          color="emerald"
          radius="xl"
          size="sm"
          mt={4}
        />
        
        <Box style={{ flex: 1 }}>
          <Group justify="space-between" wrap="nowrap" align="flex-start">
             <TextInput 
                variant="unstyled"
                value={task.title}
                onChange={(e) => onUpdate({...task, title: e.target.value})}
                size="sm"
                styles={{ 
                    input: { 
                        padding: 0, 
                        height: 'auto', 
                        minHeight: 'auto',
                        textDecoration: task.completed ? 'line-through' : 'none',
                        color: task.completed ? 'var(--mantine-color-dimmed)' : 'inherit'
                    } 
                }}
                style={{ flex: 1 }}
             />
          </Group>

          <Group mt={4} gap="xs">
             {task.dueDate && (
                 <Badge 
                    size="xs" 
                    variant="dot" 
                    color={task.completed ? 'gray' : 'orange'}
                    leftSection={task.reminderSet ? <Bell size={10} /> : <BellOff size={10} />}
                 >
                    {formatDate(task.dueDate)}
                 </Badge>
             )}
          </Group>

          <Group mt="sm" gap="md">
             {/* Date Picker Button */}
             <Box style={{ position: 'relative' }}>
                <Button 
                   variant="subtle" 
                   size="compact-xs" 
                   color="gray" 
                   leftSection={<CalendarIcon size={12} />}
                   onClick={triggerDatePicker}
                >
                    {task.dueDate ? t.reschedule : t.addDueDate}
                </Button>
                <input 
                    ref={dateInputRef}
                    type="datetime-local" 
                    style={{ 
                        position: 'absolute', 
                        top: 0, left: 0, 
                        width: '100%', height: '100%', 
                        opacity: 0, 
                        cursor: 'pointer' 
                    }}
                    onChange={handleDateChange}
                />
             </Box>

             {process.env.API_KEY && !task.completed && (
                 <Button 
                    variant="subtle" 
                    size="compact-xs" 
                    color="violet"
                    leftSection={isAiLoading ? <Loader size={10} color="violet"/> : <Sparkles size={12} />}
                    onClick={handleGenerateSubtasks}
                    disabled={isAiLoading}
                 >
                    {isAiLoading ? t.thinking : t.aiBreakdown}
                 </Button>
             )}

             <Button 
                variant="subtle" 
                size="compact-xs" 
                color="gray"
                leftSection={isExpanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
                onClick={() => setIsExpanded(!isExpanded)}
             >
                {task.subtasks.length} {t.subtasks}
             </Button>

             <ActionIcon 
                variant="subtle" 
                color="red" 
                size="sm" 
                onClick={() => onDelete(task.id)}
                style={{ marginLeft: 'auto' }}
                title={t.delete}
             >
                <Trash2 size={14} />
             </ActionIcon>
          </Group>
        </Box>
      </Group>

      <Collapse in={isExpanded} mt="xs">
          <Box pl={34} pt="xs" style={{ borderTop: '1px solid var(--mantine-color-default-border)' }}>
              {task.subtasks.map(sub => (
                  <Group key={sub.id} gap="xs" mb={4}>
                      <Checkbox 
                         checked={sub.completed}
                         onChange={() => toggleSubtask(sub.id)}
                         size="xs"
                         radius="xs"
                      />
                      <Text 
                        size="sm" 
                        c={sub.completed ? 'dimmed' : undefined} 
                        td={sub.completed ? 'line-through' : undefined}
                      >
                        {sub.title}
                      </Text>
                  </Group>
              ))}
              {task.subtasks.length === 0 && (
                  <Text size="xs" c="dimmed" fs="italic">{t.noSubtasks}</Text>
              )}
          </Box>
      </Collapse>
    </Card>
  );
};

export default TaskItem;