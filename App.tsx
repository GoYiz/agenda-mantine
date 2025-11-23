import React, { useState, useEffect, useCallback } from 'react';
import Sidebar from './components/Sidebar';
import TaskItem from './components/TaskItem';
import { Task, Project, ViewType } from './types';
import { db } from './services/storage';
import { translations, Language } from './services/translations';
import { 
  AppShell, 
  Burger, 
  Group, 
  Title, 
  ActionIcon, 
  TextInput, 
  Container, 
  Stack, 
  Text,
  Center,
  ThemeIcon,
  useMantineColorScheme,
  Loader
} from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { Bell, BellRing, Plus, Moon, Sun, Languages } from 'lucide-react';

/**
 * MAIN APPLICATION (Next.js Compatible Structure)
 */

const App: React.FC = () => {
  // --- State ---
  const [opened, { toggle }] = useDisclosure();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [currentView, setCurrentView] = useState<ViewType>(ViewType.INBOX);
  const [currentProjectId, setCurrentProjectId] = useState<string | null>(null);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [permission, setPermission] = useState<NotificationPermission>('default');
  const [loading, setLoading] = useState(true);
  const [language, setLanguage] = useState<Language>('en');
  
  const { colorScheme, toggleColorScheme } = useMantineColorScheme();
  const t = translations[language];

  // --- Data Loading ---
  const loadData = async () => {
    try {
      const [loadedTasks, loadedProjects] = await Promise.all([
        db.getTasks(),
        db.getProjects()
      ]);
      setTasks(loadedTasks);
      setProjects(loadedProjects);
    } catch (e) {
      console.error("DB Error:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    if ('Notification' in window) {
      setPermission(Notification.permission);
    }
  }, []);

  // --- CRUD Logic ---
  const addTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;

    let projectId = 'p-personal'; 
    if (currentView === ViewType.PROJECT && currentProjectId) {
      projectId = currentProjectId;
    } else if (currentView === ViewType.INBOX) {
      projectId = 'inbox';
    }

    const newTask: Task = {
      id: Math.random().toString(36).substr(2, 9),
      title: newTaskTitle,
      completed: false,
      createdAt: Date.now(),
      projectId: projectId,
      reminderSet: false,
      subtasks: []
    };

    await db.saveTask(newTask);
    setTasks(prev => [newTask, ...prev]);
    setNewTaskTitle('');
  };

  const toggleTask = async (id: string) => {
    const task = tasks.find(t => t.id === id);
    if (!task) return;
    const updated = { ...task, completed: !task.completed };
    
    await db.saveTask(updated);
    setTasks(prev => prev.map(t => t.id === id ? updated : t));
  };

  const updateTask = async (updated: Task) => {
    await db.saveTask(updated);
    setTasks(prev => prev.map(t => t.id === updated.id ? updated : t));
  };

  const deleteTask = async (id: string) => {
    if (window.confirm(t.deleteTaskConfirm)) {
      await db.deleteTask(id);
      setTasks(prev => prev.filter(t => t.id !== id));
    }
  };

  const addProject = async () => {
    const name = prompt(t.projectName);
    if (name) {
      const newProject = { 
        id: `p-${Math.random().toString(36).substr(2, 5)}`, 
        name, 
        icon: 'Hash' 
      };
      await db.saveProject(newProject);
      setProjects(prev => [...prev, newProject]);
    }
  };

  // --- Notifications ---
  const checkReminders = useCallback(() => {
    if (permission !== 'granted') return;
    const now = Date.now();
    
    tasks.forEach(task => {
      if (
        task.dueDate && 
        !task.completed && 
        task.reminderSet && 
        task.dueDate <= now && 
        task.dueDate > now - 60000 
      ) {
        new Notification(`${t.reminderTitle}: ${task.title}`, {
          body: `${t.due}: ${new Date(task.dueDate).toLocaleTimeString()}`,
          icon: '/favicon.ico'
        });
        // Update task to remove reminder flag
        const updated = { ...task, reminderSet: false };
        db.saveTask(updated);
        setTasks(prev => prev.map(t => t.id === updated.id ? updated : t));
      }
    });
  }, [tasks, permission, t]);

  useEffect(() => {
    const interval = setInterval(checkReminders, 10000);
    return () => clearInterval(interval);
  }, [checkReminders]);

  const requestNotificationPermission = async () => {
    if (!('Notification' in window)) return;
    const result = await Notification.requestPermission();
    setPermission(result);
  };

  // --- View Filtering ---
  const getFilteredTasks = () => {
    let filtered = tasks;
    if (currentView !== ViewType.DONE) filtered = filtered.filter(t => !t.completed);
    else return filtered.filter(t => t.completed);

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const endOfToday = startOfToday + 86400000;

    switch (currentView) {
      case ViewType.INBOX:
        return filtered.filter(t => t.projectId === 'inbox' || !projects.find(p => p.id === t.projectId));
      case ViewType.TODAY:
        return filtered.filter(t => t.dueDate && t.dueDate >= startOfToday && t.dueDate < endOfToday);
      case ViewType.UPCOMING:
        return filtered.filter(t => t.dueDate && t.dueDate >= endOfToday);
      case ViewType.PROJECT:
        return filtered.filter(t => t.projectId === currentProjectId);
      default:
        return filtered;
    }
  };

  const filteredTasks = getFilteredTasks();

  const getTaskCounts = () => {
    const counts: {[key: string]: number} = { inbox: 0, today: 0, upcoming: 0 };
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const endOfToday = startOfToday + 86400000;

    tasks.forEach(t => {
        if (t.completed) return;
        if (t.projectId === 'inbox' || !projects.find(p => p.id === t.projectId)) counts.inbox++;
        if (t.dueDate && t.dueDate >= startOfToday && t.dueDate < endOfToday) counts.today++;
        if (t.dueDate && t.dueDate >= endOfToday) counts.upcoming++;
        if (t.projectId) counts[t.projectId] = (counts[t.projectId] || 0) + 1;
    });
    return counts;
  };

  const getHeaderTitle = () => {
    if (currentView === ViewType.PROJECT) return projects.find(p => p.id === currentProjectId)?.name;
    switch (currentView) {
      case ViewType.INBOX: return t.inbox;
      case ViewType.TODAY: return t.today;
      case ViewType.UPCOMING: return t.upcoming;
      case ViewType.DONE: return t.completed;
      default: return t.appTitle;
    }
  };

  if (loading) return <Center h="100vh"><Loader /></Center>;

  return (
    <AppShell
      header={{ height: 60 }}
      navbar={{
        width: 300,
        breakpoint: 'sm',
        collapsed: { mobile: !opened },
      }}
      padding="md"
    >
      <AppShell.Header>
        <Group h="100%" px="md" justify="space-between">
          <Group>
            <Burger opened={opened} onClick={toggle} hiddenFrom="sm" size="sm" />
            <Title order={3} tt="capitalize">
                {getHeaderTitle()}
            </Title>
            <Text size="xs" bg="var(--mantine-color-default-hover)" px={6} py={2} style={{ borderRadius: 4 }}>
                {filteredTasks.length} {t.tasks}
            </Text>
          </Group>

          <Group>
             <ActionIcon 
                variant="default" 
                onClick={() => setLanguage(l => l === 'en' ? 'zh' : 'en')} 
                size="lg" 
                radius="xl"
                title={t.language}
             >
                <Languages size={18} />
             </ActionIcon>

             <ActionIcon variant="default" onClick={toggleColorScheme} size="lg" radius="xl">
                {colorScheme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
             </ActionIcon>
             
             {permission !== 'granted' ? (
                <ActionIcon variant="light" color="blue" onClick={requestNotificationPermission} size="lg" radius="xl">
                    <BellRing size={18} />
                </ActionIcon>
             ) : (
                 <ActionIcon variant="subtle" color="gray" size="lg" radius="xl">
                    <Bell size={18} />
                 </ActionIcon>
             )}
          </Group>
        </Group>
      </AppShell.Header>

      <AppShell.Navbar>
        <Sidebar
          currentView={currentView}
          currentProjectId={currentProjectId}
          projects={projects}
          onNavigate={(v, pid) => {
              setCurrentView(v);
              setCurrentProjectId(pid || null);
              if (window.innerWidth < 768) toggle();
          }}
          onAddProject={addProject}
          taskCounts={getTaskCounts()}
          t={t}
        />
      </AppShell.Navbar>

      <AppShell.Main>
        <Container size="md">
          {currentView !== ViewType.DONE && (
              <form onSubmit={addTask}>
                  <TextInput
                    size="lg"
                    radius="md"
                    placeholder={`${t.addTaskPlaceholder} ${currentView === ViewType.PROJECT ? t.thisProject : t.inbox}...`}
                    value={newTaskTitle}
                    onChange={(e) => setNewTaskTitle(e.target.value)}
                    leftSection={<Plus size={20} />}
                    mb="xl"
                    styles={{ input: { boxShadow: '0 4px 12px rgba(0,0,0,0.05)' } }}
                  />
              </form>
          )}

          <Stack gap="sm">
             {filteredTasks.length === 0 ? (
                 <Center py="xl" style={{ flexDirection: 'column', opacity: 0.5 }}>
                    <ThemeIcon size={60} radius="md" variant="light" color="gray" mb="md">
                        <Plus size={30} />
                    </ThemeIcon>
                    <Text>{t.noTasks}</Text>
                 </Center>
             ) : (
                 filteredTasks.map(task => (
                     <TaskItem 
                        key={task.id} 
                        task={task} 
                        onToggle={toggleTask}
                        onDelete={deleteTask}
                        onUpdate={updateTask}
                        t={t}
                     />
                 ))
             )}
          </Stack>
        </Container>
      </AppShell.Main>
    </AppShell>
  );
};

export default App;