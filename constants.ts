
import { Task, TaskType, TaskStatus, Directive, AppUser, UserRole, Company } from './types';

export const SYSTEM_ROOT_ID = 'usr-root-elias';
export const SYSTEM_COMPANY_ID = 'comp-system';

// Tasky Brand Identity
export const TASKY_ORANGE = '#ea580c';
export const TASKY_LOGO = 'https://i.postimg.cc/CLNJH9F3/logo-for-user-task-manager-app-without-baground-caled-tasky.jpg';

export const INITIAL_COMPANIES: Company[] = [
  {
    id: SYSTEM_COMPANY_ID,
    name: 'TASKY GLOBAL ADMIN',
    logo: TASKY_LOGO,
    primaryColor: TASKY_ORANGE
  }
];

export const USERS: AppUser[] = [
  { 
    id: SYSTEM_ROOT_ID, 
    username: 'elias', 
    password: 'Sspidereg.com', 
    name: 'Elias (System Root)', 
    role: UserRole.TOP_MANAGER, 
    department: 'Global Supervision',
    companyIds: [SYSTEM_COMPANY_ID],
    isHidden: true
  }
];

export const DIRECTIVES: Directive[] = [];
export const INITIAL_TASKS: Task[] = [];
