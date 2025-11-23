import Dexie, { Table } from 'dexie';
import { Task, Project, SubTask } from '../types';

// --- Database Interface (Adapter Pattern) ---
export interface DatabaseAdapter {
  getTasks(): Promise<Task[]>;
  saveTask(task: Task): Promise<void>;
  deleteTask(id: string): Promise<void>;
  getProjects(): Promise<Project[]>;
  saveProject(project: Project): Promise<void>;
  deleteProject(id: string): Promise<void>;
}

// --- 1. Dexie Implementation (IndexedDB) ---
class AgendaDexie extends Dexie implements DatabaseAdapter {
  tasks!: Table<Task, string>;
  projects!: Table<Project, string>;

  constructor() {
    super('AgendaDB');
    // Cast to any to resolve TS error regarding version method visibility on extended class
    (this as any).version(1).stores({
      tasks: 'id, title, projectId, completed, dueDate',
      projects: 'id, name'
    });
  }

  async getTasks(): Promise<Task[]> {
    return await this.tasks.toArray();
  }

  async saveTask(task: Task): Promise<void> {
    await this.tasks.put(task);
  }

  async deleteTask(id: string): Promise<void> {
    await this.tasks.delete(id);
  }

  async getProjects(): Promise<Project[]> {
    const projects = await this.projects.toArray();
    if (projects.length === 0) {
      // Seed default projects
      const defaults = [
        { id: 'p-work', name: 'Work', icon: 'Briefcase' },
        { id: 'p-personal', name: 'Personal', icon: 'User' },
      ];
      await this.projects.bulkPut(defaults);
      return defaults;
    }
    return projects;
  }

  async saveProject(project: Project): Promise<void> {
    await this.projects.put(project);
  }

  async deleteProject(id: string): Promise<void> {
    await this.projects.delete(id);
  }
}

// --- 2. SQLite Implementation (Simulation/Stub for Client-Side) ---
// Note: Real sqlite3 requires Node.js bindings or WASM. 
// This class demonstrates the structure for the requested "sqlite3" support.
class SqliteAdapter implements DatabaseAdapter {
  private dbPath: string;

  constructor(path: string = 'agenda.db') {
    this.dbPath = path;
    console.log(`[SQLite] Initialized at ${this.dbPath}`);
    // In a real Node.js Next.js app, you would initialize `better-sqlite3` or `sqlite3` here.
    // const Database = require('better-sqlite3');
    // this.db = new Database(path);
  }

  async getTasks(): Promise<Task[]> {
    console.log("[SQLite] SELECT * FROM tasks");
    // return this.db.prepare('SELECT * FROM tasks').all();
    throw new Error("SQLite adapter requires Server-Side Environment (Node.js). Use Dexie for Browser.");
  }

  async saveTask(task: Task): Promise<void> {
    console.log("[SQLite] INSERT OR REPLACE INTO tasks ...", task);
    // const stmt = this.db.prepare('INSERT OR REPLACE INTO tasks (id, title, ...) VALUES (...)');
    // stmt.run(task.id, task.title, ...);
    throw new Error("SQLite adapter requires Server-Side Environment.");
  }

  async deleteTask(id: string): Promise<void> {
    console.log(`[SQLite] DELETE FROM tasks WHERE id = ${id}`);
  }

  async getProjects(): Promise<Project[]> {
    console.log("[SQLite] SELECT * FROM projects");
    return [];
  }

  async saveProject(project: Project): Promise<void> {
    console.log("[SQLite] INSERT OR REPLACE INTO projects ...", project);
  }

  async deleteProject(id: string): Promise<void> {
    console.log(`[SQLite] DELETE FROM projects WHERE id = ${id}`);
  }
}

// --- Switcher Configuration ---
// Toggle this to 'SQLITE' to simulate the server-side logic (will log to console/throw in browser)
const DB_MODE: 'DEXIE' | 'SQLITE' = 'DEXIE';

export const db = DB_MODE === 'DEXIE' ? new AgendaDexie() : new SqliteAdapter();